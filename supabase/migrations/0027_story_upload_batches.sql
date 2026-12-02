alter table public.ocr_import_runs
  drop constraint if exists ocr_import_runs_import_mode_check;

alter table public.ocr_import_runs
  add constraint ocr_import_runs_import_mode_check
  check (import_mode in ('manual_upload_folder', 'story_screenshot_upload', 'scheduled_automation'));

create table public.story_upload_batches (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  target_week_start date not null,
  source_type text not null check (source_type in ('instagram_story_screenshots')),
  status text not null check (status in ('draft', 'uploaded', 'processing', 'processed', 'failed')) default 'draft',
  upload_count integer not null default 0,
  notes text,
  error_message text,
  linked_import_run_id uuid references public.ocr_import_runs (id) on delete set null,
  uploaded_by uuid references public.profiles (id) on delete set null,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.story_upload_files (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.story_upload_batches (id) on delete cascade,
  group_id uuid not null references public.groups (id) on delete cascade,
  storage_path text not null unique,
  original_name text not null,
  mime_type text,
  byte_size integer,
  day_hint text not null check (day_hint in ('Ponedeljak', 'Utorak', 'Sreda', 'Cetvrtak', 'Petak', 'Subota')),
  sort_order integer not null check (sort_order between 1 and 6),
  uploaded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index story_upload_batches_group_status_idx
  on public.story_upload_batches (group_id, status, created_at desc);

create index story_upload_files_batch_order_idx
  on public.story_upload_files (batch_id, sort_order);

create trigger set_story_upload_batches_updated_at
  before update on public.story_upload_batches
  for each row execute procedure public.set_updated_at();

create trigger set_story_upload_files_updated_at
  before update on public.story_upload_files
  for each row execute procedure public.set_updated_at();

alter table public.story_upload_batches enable row level security;
alter table public.story_upload_files enable row level security;

create policy "story_upload_batches_group_member_select"
  on public.story_upload_batches
  for select
  to authenticated
  using (
    public.current_user_is_group_member(group_id)
    or public.current_user_is_group_admin(group_id)
  );

create policy "story_upload_batches_group_member_insert"
  on public.story_upload_batches
  for insert
  to authenticated
  with check (
    (
      public.current_user_is_group_member(group_id)
      or public.current_user_is_group_admin(group_id)
    )
    and uploaded_by = auth.uid()
    and created_by = auth.uid()
    and updated_by = auth.uid()
  );

create policy "story_upload_batches_group_member_update"
  on public.story_upload_batches
  for update
  to authenticated
  using (
    public.current_user_is_group_admin(group_id)
    or uploaded_by = auth.uid()
  )
  with check (
    public.current_user_is_group_admin(group_id)
    or uploaded_by = auth.uid()
  );

create policy "story_upload_files_group_member_select"
  on public.story_upload_files
  for select
  to authenticated
  using (
    public.current_user_is_group_member(group_id)
    or public.current_user_is_group_admin(group_id)
  );

create policy "story_upload_files_group_member_insert"
  on public.story_upload_files
  for insert
  to authenticated
  with check (
    (
      public.current_user_is_group_member(group_id)
      or public.current_user_is_group_admin(group_id)
    )
    and uploaded_by = auth.uid()
  );

create policy "story_upload_files_group_member_update"
  on public.story_upload_files
  for update
  to authenticated
  using (
    public.current_user_is_group_admin(group_id)
    or uploaded_by = auth.uid()
  )
  with check (
    public.current_user_is_group_admin(group_id)
    or uploaded_by = auth.uid()
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'story-screenshots',
  'story-screenshots',
  false,
  6291456,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "story_screenshots_select_own" on storage.objects;
drop policy if exists "story_screenshots_insert_own" on storage.objects;
drop policy if exists "story_screenshots_update_own" on storage.objects;
drop policy if exists "story_screenshots_delete_own" on storage.objects;

create policy "story_screenshots_select_own"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'story-screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "story_screenshots_insert_own"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'story-screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "story_screenshots_update_own"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'story-screenshots'
    and owner = auth.uid()
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'story-screenshots'
    and owner = auth.uid()
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "story_screenshots_delete_own"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'story-screenshots'
    and owner = auth.uid()
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create or replace function public.create_story_upload_batch(
  p_group_id uuid,
  p_target_week_start date,
  p_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile_id uuid := auth.uid();
  v_batch_id uuid;
begin
  if v_profile_id is null then
    raise exception 'Authentication required.';
  end if;

  if not (
    public.current_user_is_group_member(p_group_id)
    or public.current_user_is_group_admin(p_group_id)
  ) then
    raise exception 'Only active group members can upload workout screenshots.';
  end if;

  insert into public.story_upload_batches (
    group_id,
    target_week_start,
    source_type,
    status,
    notes,
    uploaded_by,
    created_by,
    updated_by
  )
  values (
    p_group_id,
    p_target_week_start,
    'instagram_story_screenshots',
    'draft',
    nullif(trim(p_notes), ''),
    v_profile_id,
    v_profile_id,
    v_profile_id
  )
  returning id into v_batch_id;

  return v_batch_id;
end;
$$;

grant execute on function public.create_story_upload_batch(uuid, date, text) to authenticated;

create or replace function public.finalize_story_upload_batch(
  p_batch_id uuid,
  p_files jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile_id uuid := auth.uid();
  v_batch public.story_upload_batches%rowtype;
  v_file jsonb;
  v_storage_path text;
  v_original_name text;
  v_mime_type text;
  v_byte_size integer;
  v_day_hint text;
  v_sort_order integer;
  v_file_count integer := 0;
  v_unique_day_count integer;
begin
  if v_profile_id is null then
    raise exception 'Authentication required.';
  end if;

  select *
  into v_batch
  from public.story_upload_batches
  where id = p_batch_id;

  if not found then
    raise exception 'Story upload batch not found.';
  end if;

  if not (
    public.current_user_is_group_admin(v_batch.group_id)
    or v_batch.uploaded_by = v_profile_id
  ) then
    raise exception 'You do not have access to finalize this upload batch.';
  end if;

  if v_batch.status not in ('draft', 'failed') then
    raise exception 'Only draft or failed upload batches can be finalized.';
  end if;

  if jsonb_typeof(coalesce(p_files, 'null'::jsonb)) <> 'array' then
    raise exception 'Upload files payload must be a JSON array.';
  end if;

  if jsonb_array_length(p_files) <> 6 then
    raise exception 'Exactly six screenshots are required (Monday through Saturday).';
  end if;

  select count(distinct entry ->> 'day_hint')
  into v_unique_day_count
  from jsonb_array_elements(p_files) as entry;

  if v_unique_day_count <> 6 then
    raise exception 'Each screenshot must be assigned a unique weekday.';
  end if;

  delete from public.story_upload_files
  where batch_id = p_batch_id;

  for v_file in
    select value from jsonb_array_elements(p_files)
  loop
    v_storage_path := nullif(trim(v_file ->> 'storage_path'), '');
    v_original_name := nullif(trim(v_file ->> 'original_name'), '');
    v_mime_type := nullif(trim(v_file ->> 'mime_type'), '');
    v_byte_size := nullif(v_file ->> 'byte_size', '')::integer;
    v_day_hint := nullif(trim(v_file ->> 'day_hint'), '');
    v_sort_order := nullif(v_file ->> 'sort_order', '')::integer;

    if v_storage_path is null or v_original_name is null or v_day_hint is null or v_sort_order is null then
      raise exception 'Each uploaded screenshot must include storage_path, original_name, day_hint, and sort_order.';
    end if;

    if v_storage_path not like v_profile_id::text || '/%' then
      raise exception 'Story screenshot storage paths must stay within the uploader''s folder.';
    end if;

    if v_storage_path not like v_profile_id::text || '/' || p_batch_id::text || '/%' then
      raise exception 'Story screenshot storage paths must include the upload batch id.';
    end if;

    insert into public.story_upload_files (
      batch_id,
      group_id,
      storage_path,
      original_name,
      mime_type,
      byte_size,
      day_hint,
      sort_order,
      uploaded_by
    )
    values (
      p_batch_id,
      v_batch.group_id,
      v_storage_path,
      v_original_name,
      v_mime_type,
      v_byte_size,
      v_day_hint,
      v_sort_order,
      v_profile_id
    );

    v_file_count := v_file_count + 1;
  end loop;

  update public.story_upload_batches
  set
    upload_count = v_file_count,
    status = 'uploaded',
    error_message = null,
    updated_by = v_profile_id
  where id = p_batch_id;

  return p_batch_id;
end;
$$;

grant execute on function public.finalize_story_upload_batch(uuid, jsonb) to authenticated;
