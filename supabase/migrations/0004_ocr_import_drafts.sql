create table public.ocr_import_runs (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  import_mode text not null check (import_mode in ('manual_upload_folder', 'scheduled_automation')),
  source_ref text,
  parser_version text not null,
  status text not null check (status in ('pending_review', 'processed', 'failed')) default 'pending_review',
  source_payload jsonb not null default '{}'::jsonb,
  started_at timestamptz not null default timezone('utc', now()),
  completed_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.workout_drafts (
  id uuid primary key default gen_random_uuid(),
  import_run_id uuid not null references public.ocr_import_runs (id) on delete cascade,
  group_id uuid not null references public.groups (id) on delete cascade,
  published_workout_id uuid references public.workouts (id) on delete set null,
  workout_date date,
  detected_day text not null,
  title text not null,
  source_file text not null,
  normalized_file text,
  source_image_path text,
  recognition_mode text not null,
  raw_text text,
  time_cap text,
  rx_plus text,
  score_hint text,
  context jsonb not null default '[]'::jsonb,
  segments jsonb not null default '[]'::jsonb,
  template_alignment jsonb not null default '[]'::jsonb,
  ocr_lines jsonb not null default '[]'::jsonb,
  draft_payload jsonb not null default '{}'::jsonb,
  review_status text not null check (review_status in ('pending_review', 'approved', 'rejected')) default 'pending_review',
  review_notes text,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index ocr_import_runs_group_status_idx
  on public.ocr_import_runs (group_id, status, started_at desc);

create index workout_drafts_group_review_idx
  on public.workout_drafts (group_id, review_status, workout_date);

create index workout_drafts_import_run_idx
  on public.workout_drafts (import_run_id);

create trigger set_ocr_import_runs_updated_at
  before update on public.ocr_import_runs
  for each row execute procedure public.set_updated_at();

create trigger set_workout_drafts_updated_at
  before update on public.workout_drafts
  for each row execute procedure public.set_updated_at();

alter table public.ocr_import_runs enable row level security;
alter table public.workout_drafts enable row level security;

create policy "ocr_import_runs_admin_only"
  on public.ocr_import_runs
  for all
  to authenticated
  using (public.current_user_is_group_admin(group_id))
  with check (public.current_user_is_group_admin(group_id));

create policy "workout_drafts_admin_only"
  on public.workout_drafts
  for all
  to authenticated
  using (public.current_user_is_group_admin(group_id))
  with check (public.current_user_is_group_admin(group_id));
