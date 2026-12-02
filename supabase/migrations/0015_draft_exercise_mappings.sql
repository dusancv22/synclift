create table public.workout_draft_exercise_mappings (
  id uuid primary key default gen_random_uuid(),
  draft_id uuid not null references public.workout_drafts (id) on delete cascade,
  import_run_id uuid not null references public.ocr_import_runs (id) on delete cascade,
  group_id uuid not null references public.groups (id) on delete cascade,
  exercise_id uuid references public.exercises (id) on delete set null,
  segment_type text,
  segment_heading text,
  segment_index integer not null,
  line_index integer not null,
  source_text text not null,
  normalized_text text not null,
  matched_text text,
  mapping_status text not null check (mapping_status in ('resolved', 'unresolved', 'ignored')) default 'unresolved',
  match_method text,
  match_score numeric(5, 3),
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint workout_draft_exercise_mappings_resolved_requires_exercise
    check (mapping_status <> 'resolved' or exercise_id is not null)
);

create index workout_draft_exercise_mappings_draft_status_idx
  on public.workout_draft_exercise_mappings (draft_id, mapping_status, segment_index, line_index);

create index workout_draft_exercise_mappings_group_status_idx
  on public.workout_draft_exercise_mappings (group_id, mapping_status, updated_at desc);

create index workout_draft_exercise_mappings_exercise_idx
  on public.workout_draft_exercise_mappings (exercise_id);

create trigger set_workout_draft_exercise_mappings_updated_at
  before update on public.workout_draft_exercise_mappings
  for each row execute procedure public.set_updated_at();

alter table public.workout_draft_exercise_mappings enable row level security;

create policy "workout_draft_exercise_mappings_admin_only"
  on public.workout_draft_exercise_mappings
  for all
  to authenticated
  using (public.current_user_is_group_admin(group_id))
  with check (public.current_user_is_group_admin(group_id));

create or replace function public.should_track_draft_exercise_line(
  p_source_text text,
  p_segment_type text default null
)
returns boolean
language sql
immutable
set search_path = ''
as $$
  with normalized as (
    select public.normalize_workout_text(p_source_text) as value
  )
  select
    case
      when value = '' then false
      when lower(coalesce(p_segment_type, '')) in ('rest', 'format', 'workout') then false
      when value ~ '^[0-9]+\s+rounds?$' then false
      when value ~ '^(score|rest|continue where you left off|rx|tc|time cap)\b' then false
      when value ~ '^(barbell|dumbbell)\b' then false
      when value like 'build to a heavy%' then false
      else true
    end
  from normalized;
$$;

create or replace function public.refresh_draft_exercise_mappings_internal(
  p_draft_id uuid
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_draft public.workout_drafts%rowtype;
  v_inserted_count integer;
begin
  select *
  into v_draft
  from public.workout_drafts wd
  where wd.id = p_draft_id;

  if not found then
    raise exception 'Workout draft not found.';
  end if;

  delete from public.workout_draft_exercise_mappings
  where draft_id = p_draft_id;

  with segment_lines as (
    select
      v_draft.id as draft_id,
      v_draft.import_run_id as import_run_id,
      v_draft.group_id as group_id,
      lower(coalesce(segment.value ->> 'type', '')) as segment_type,
      nullif(trim(segment.value ->> 'heading'), '') as segment_heading,
      (segment.ordinality - 1)::integer as segment_index,
      (line.ordinality - 1)::integer as line_index,
      trim(line.value) as source_text
    from jsonb_array_elements(coalesce(v_draft.segments, '[]'::jsonb)) with ordinality as segment(value, ordinality)
    cross join lateral jsonb_array_elements_text(coalesce(segment.value -> 'lines', '[]'::jsonb)) with ordinality as line(value, ordinality)
  ),
  fallback_lines as (
    select
      v_draft.id as draft_id,
      v_draft.import_run_id as import_run_id,
      v_draft.group_id as group_id,
      'raw_text'::text as segment_type,
      null::text as segment_heading,
      0::integer as segment_index,
      (raw.ordinality - 1)::integer as line_index,
      btrim(raw.value) as source_text
    from regexp_split_to_table(coalesce(v_draft.raw_text, ''), '\s*\|\s*') with ordinality as raw(value, ordinality)
    where not exists (select 1 from segment_lines)
  ),
  candidate_lines as (
    select
      lines.draft_id,
      lines.import_run_id,
      lines.group_id,
      lines.segment_type,
      lines.segment_heading,
      lines.segment_index,
      lines.line_index,
      lines.source_text,
      public.normalize_workout_text(lines.source_text) as normalized_text
    from (
      select * from segment_lines
      union all
      select * from fallback_lines
    ) lines
    where public.should_track_draft_exercise_line(lines.source_text, lines.segment_type)
  ),
  candidate_matches as (
    select
      cl.draft_id,
      cl.import_run_id,
      cl.group_id,
      cl.segment_type,
      cl.segment_heading,
      cl.segment_index,
      cl.line_index,
      cl.source_text,
      cl.normalized_text,
      candidate.value as matched_text,
      e.id as exercise_id,
      position(
        ' ' || candidate.normalized_candidate || ' '
        in ' ' || cl.normalized_text || ' '
      ) as match_pos,
      length(candidate.normalized_candidate) as candidate_length
    from candidate_lines cl
    join public.exercises e
      on e.status = 'published'
    cross join lateral unnest(array[e.canonical_name]::text[] || e.aliases) as candidate_text(value)
    cross join lateral (
      select
        candidate_text.value,
        public.normalize_workout_text(candidate_text.value) as normalized_candidate
    ) candidate
    where candidate.normalized_candidate <> ''
      and position(
        ' ' || candidate.normalized_candidate || ' '
        in ' ' || cl.normalized_text || ' '
      ) > 0
  ),
  best_matches as (
    select distinct on (
      draft_id,
      segment_index,
      line_index,
      source_text,
      exercise_id
    )
      draft_id,
      import_run_id,
      group_id,
      segment_type,
      segment_heading,
      segment_index,
      line_index,
      source_text,
      normalized_text,
      matched_text,
      exercise_id
    from candidate_matches
    order by
      draft_id,
      segment_index,
      line_index,
      source_text,
      exercise_id,
      match_pos asc,
      candidate_length desc,
      matched_text asc
  ),
  inserted_resolved as (
    insert into public.workout_draft_exercise_mappings (
      draft_id,
      import_run_id,
      group_id,
      exercise_id,
      segment_type,
      segment_heading,
      segment_index,
      line_index,
      source_text,
      normalized_text,
      matched_text,
      mapping_status,
      match_method,
      match_score
    )
    select
      bm.draft_id,
      bm.import_run_id,
      bm.group_id,
      bm.exercise_id,
      bm.segment_type,
      bm.segment_heading,
      bm.segment_index,
      bm.line_index,
      bm.source_text,
      bm.normalized_text,
      bm.matched_text,
      'resolved',
      'catalog_match',
      1.000
    from best_matches bm
    returning 1
  ),
  inserted_unresolved as (
    insert into public.workout_draft_exercise_mappings (
      draft_id,
      import_run_id,
      group_id,
      exercise_id,
      segment_type,
      segment_heading,
      segment_index,
      line_index,
      source_text,
      normalized_text,
      matched_text,
      mapping_status,
      match_method,
      match_score
    )
    select
      cl.draft_id,
      cl.import_run_id,
      cl.group_id,
      null,
      cl.segment_type,
      cl.segment_heading,
      cl.segment_index,
      cl.line_index,
      cl.source_text,
      cl.normalized_text,
      null,
      'unresolved',
      'needs_review',
      null
    from candidate_lines cl
    where not exists (
      select 1
      from best_matches bm
      where bm.draft_id = cl.draft_id
        and bm.segment_index = cl.segment_index
        and bm.line_index = cl.line_index
        and bm.source_text = cl.source_text
    )
    returning 1
  )
  select
    coalesce((select count(*) from inserted_resolved), 0)
    + coalesce((select count(*) from inserted_unresolved), 0)
  into v_inserted_count;

  return coalesce(v_inserted_count, 0);
end;
$$;

create or replace function public.refresh_draft_exercise_mappings(
  p_draft_id uuid
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_group_id uuid;
begin
  select wd.group_id
  into v_group_id
  from public.workout_drafts wd
  where wd.id = p_draft_id;

  if not found then
    raise exception 'Workout draft not found.';
  end if;

  if not public.current_user_is_group_admin(v_group_id) then
    raise exception 'Only group admins can refresh draft exercise mappings.';
  end if;

  return public.refresh_draft_exercise_mappings_internal(p_draft_id);
end;
$$;

create or replace function public.sync_workout_exercises_from_draft_mappings(
  p_draft_id uuid,
  p_workout_id uuid
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inserted_count integer;
begin
  delete from public.workout_exercises
  where workout_id = p_workout_id;

  with ranked_mappings as (
    select distinct on (mapping.exercise_id)
      mapping.exercise_id,
      mapping.source_text,
      mapping.segment_index,
      mapping.line_index
    from public.workout_draft_exercise_mappings mapping
    where mapping.draft_id = p_draft_id
      and mapping.mapping_status = 'resolved'
      and mapping.exercise_id is not null
    order by
      mapping.exercise_id,
      mapping.segment_index asc,
      mapping.line_index asc,
      mapping.created_at asc,
      mapping.id asc
  ),
  inserted as (
    insert into public.workout_exercises (
      workout_id,
      exercise_id,
      notes,
      sort_order
    )
    select
      p_workout_id,
      ranked.exercise_id,
      ranked.source_text,
      row_number() over (
        order by ranked.segment_index asc, ranked.line_index asc, ranked.exercise_id asc
      ) - 1
    from ranked_mappings ranked
    order by ranked.segment_index asc, ranked.line_index asc, ranked.exercise_id asc
    returning 1
  )
  select count(*)::integer
  into v_inserted_count
  from inserted;

  return coalesce(v_inserted_count, 0);
end;
$$;

create or replace function public.list_draft_exercise_mappings(
  p_draft_id uuid
)
returns table (
  mapping_id uuid,
  draft_id uuid,
  import_run_id uuid,
  group_id uuid,
  exercise_id uuid,
  canonical_name text,
  aliases text[],
  exercise_status public.exercise_status,
  tutorial_url text,
  description text,
  segment_type text,
  segment_heading text,
  segment_index integer,
  line_index integer,
  source_text text,
  normalized_text text,
  matched_text text,
  mapping_status text,
  match_method text,
  match_score numeric,
  created_at timestamptz,
  updated_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_group_id uuid;
begin
  select wd.group_id
  into v_group_id
  from public.workout_drafts wd
  where wd.id = p_draft_id;

  if not found then
    raise exception 'Workout draft not found.';
  end if;

  if not public.current_user_is_group_admin(v_group_id) then
    raise exception 'Only group admins can view draft exercise mappings.';
  end if;

  return query
  select
    mapping.id,
    mapping.draft_id,
    mapping.import_run_id,
    mapping.group_id,
    mapping.exercise_id,
    exercise.canonical_name,
    coalesce(exercise.aliases, '{}'::text[]),
    exercise.status,
    exercise.tutorial_url,
    exercise.description,
    mapping.segment_type,
    mapping.segment_heading,
    mapping.segment_index,
    mapping.line_index,
    mapping.source_text,
    mapping.normalized_text,
    mapping.matched_text,
    mapping.mapping_status,
    mapping.match_method,
    mapping.match_score,
    mapping.created_at,
    mapping.updated_at
  from public.workout_draft_exercise_mappings mapping
  left join public.exercises exercise
    on exercise.id = mapping.exercise_id
  where mapping.draft_id = p_draft_id
  order by
    mapping.segment_index asc,
    mapping.line_index asc,
    mapping.mapping_status asc,
    exercise.canonical_name asc nulls last,
    mapping.created_at asc;
end;
$$;

create or replace function public.update_draft_exercise_mapping(
  p_mapping_id uuid,
  p_mapping_status text,
  p_exercise_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_mapping public.workout_draft_exercise_mappings%rowtype;
  v_canonical_name text;
begin
  select *
  into v_mapping
  from public.workout_draft_exercise_mappings mapping
  where mapping.id = p_mapping_id;

  if not found then
    raise exception 'Draft exercise mapping not found.';
  end if;

  if not public.current_user_is_group_admin(v_mapping.group_id) then
    raise exception 'Only group admins can update draft exercise mappings.';
  end if;

  if p_mapping_status not in ('resolved', 'unresolved', 'ignored') then
    raise exception 'Invalid mapping status.';
  end if;

  if p_mapping_status = 'resolved' and p_exercise_id is null then
    raise exception 'Resolved mappings require an exercise.';
  end if;

  if p_exercise_id is not null then
    select e.canonical_name
    into v_canonical_name
    from public.exercises e
    where e.id = p_exercise_id;

    if not found then
      raise exception 'Exercise not found.';
    end if;
  else
    v_canonical_name := null;
  end if;

  update public.workout_draft_exercise_mappings
  set
    exercise_id = case
      when p_mapping_status = 'resolved' then p_exercise_id
      else null
    end,
    matched_text = case
      when p_mapping_status = 'resolved' then coalesce(v_canonical_name, matched_text)
      else matched_text
    end,
    mapping_status = p_mapping_status,
    match_method = case
      when p_mapping_status = 'resolved' then 'manual_admin'
      when p_mapping_status = 'ignored' then 'manual_ignore'
      else 'manual_reset'
    end,
    match_score = case
      when p_mapping_status = 'resolved' then 1.000
      else null
    end,
    updated_by = auth.uid(),
    updated_at = timezone('utc', now())
  where id = p_mapping_id;

  return p_mapping_id;
end;
$$;

create or replace function public.refresh_workout_draft_exercise_mappings_on_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.refresh_draft_exercise_mappings_internal(new.id);
  return new;
end;
$$;

drop trigger if exists refresh_workout_draft_exercise_mappings_on_change
  on public.workout_drafts;

create trigger refresh_workout_draft_exercise_mappings_on_change
  after insert or update of group_id, raw_text, segments
  on public.workout_drafts
  for each row execute procedure public.refresh_workout_draft_exercise_mappings_on_change();

do $$
declare
  v_draft_id uuid;
begin
  for v_draft_id in
    select wd.id
    from public.workout_drafts wd
  loop
    perform public.refresh_draft_exercise_mappings_internal(v_draft_id);
  end loop;
end;
$$;

grant execute on function public.should_track_draft_exercise_line(text, text) to authenticated;
grant execute on function public.refresh_draft_exercise_mappings(uuid) to authenticated;
grant execute on function public.list_draft_exercise_mappings(uuid) to authenticated;
grant execute on function public.update_draft_exercise_mapping(uuid, text, uuid) to authenticated;

create or replace function public.publish_workout_draft(p_draft_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_draft public.workout_drafts%rowtype;
  v_workout_id uuid;
  v_now timestamptz := timezone('utc', now());
  v_description text;
  v_linked_count integer;
begin
  select *
  into v_draft
  from public.workout_drafts wd
  where wd.id = p_draft_id;

  if not found then
    raise exception 'Workout draft not found.';
  end if;

  if not public.current_user_is_group_admin(v_draft.group_id) then
    raise exception 'Only group admins can publish workout drafts.';
  end if;

  if v_draft.workout_date is null then
    raise exception 'Workout draft must have a workout date before publishing.';
  end if;

  if v_draft.review_status = 'rejected' then
    raise exception 'Rejected workout drafts cannot be published.';
  end if;

  v_description := regexp_replace(
    coalesce(nullif(v_draft.raw_text, ''), v_draft.title),
    '\s*\|\s*',
    ' • ',
    'g'
  );

  if v_draft.published_workout_id is null then
    insert into public.workouts (
      group_id,
      workout_date,
      title,
      description,
      raw_text,
      source_type,
      status,
      published_at,
      created_by,
      updated_by
    )
    values (
      v_draft.group_id,
      v_draft.workout_date,
      v_draft.title,
      v_description,
      v_draft.raw_text,
      'ocr',
      'published',
      v_now,
      auth.uid(),
      auth.uid()
    )
    returning id into v_workout_id;
  else
    update public.workouts
    set
      workout_date = v_draft.workout_date,
      title = v_draft.title,
      description = v_description,
      raw_text = v_draft.raw_text,
      source_type = 'ocr',
      status = 'published',
      published_at = coalesce(published_at, v_now),
      updated_by = auth.uid(),
      updated_at = v_now
    where id = v_draft.published_workout_id
    returning id into v_workout_id;

    if v_workout_id is null then
      raise exception 'Linked published workout could not be updated.';
    end if;
  end if;

  perform public.refresh_draft_exercise_mappings_internal(v_draft.id);

  v_linked_count := public.sync_workout_exercises_from_draft_mappings(v_draft.id, v_workout_id);

  if coalesce(v_linked_count, 0) = 0 then
    perform public.refresh_workout_exercises_from_text(
      v_workout_id,
      coalesce(v_draft.raw_text, v_draft.title)
    );
  end if;

  update public.workout_drafts
  set
    review_status = 'approved',
    published_workout_id = v_workout_id,
    updated_by = auth.uid(),
    updated_at = v_now
  where id = v_draft.id;

  update public.ocr_import_runs ir
  set
    status = 'processed',
    completed_at = coalesce(ir.completed_at, v_now),
    updated_by = auth.uid(),
    updated_at = v_now
  where ir.id = v_draft.import_run_id
    and not exists (
      select 1
      from public.workout_drafts wd
      where wd.import_run_id = ir.id
        and wd.review_status = 'pending_review'
    );

  return v_workout_id;
end;
$$;
