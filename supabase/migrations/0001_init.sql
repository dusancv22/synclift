create extension if not exists pgcrypto;

create type public.group_role as enum ('member', 'admin');
create type public.member_status as enum ('active', 'inactive');
create type public.workout_status as enum ('draft', 'published', 'archived');
create type public.workout_source as enum ('manual', 'ocr', 'imported');
create type public.exercise_status as enum ('draft', 'published');
create type public.score_type as enum ('time', 'rounds_reps', 'weight', 'reps', 'distance', 'points', 'other');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text unique,
  display_name text,
  avatar_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  timezone text not null default 'Europe/Belgrade',
  is_default boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  role public.group_role not null default 'member',
  status public.member_status not null default 'active',
  joined_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (group_id, profile_id)
);

create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  canonical_name text not null unique,
  aliases text[] not null default '{}',
  description text,
  tutorial_url text,
  status public.exercise_status not null default 'published',
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.workouts (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  workout_date date not null,
  title text not null,
  description text,
  raw_text text,
  source_type public.workout_source not null default 'manual',
  status public.workout_status not null default 'draft',
  published_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.workout_exercises (
  id uuid primary key default gen_random_uuid(),
  workout_id uuid not null references public.workouts (id) on delete cascade,
  exercise_id uuid not null references public.exercises (id) on delete restrict,
  sort_order integer not null default 0,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  unique (workout_id, exercise_id)
);

create table public.result_entries (
  id uuid primary key default gen_random_uuid(),
  workout_id uuid not null references public.workouts (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  score_type public.score_type not null,
  score_display text not null,
  primary_value numeric,
  secondary_value numeric,
  notes text,
  submitted_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (workout_id, profile_id)
);

create table public.exercise_logs (
  id uuid primary key default gen_random_uuid(),
  result_entry_id uuid not null references public.result_entries (id) on delete cascade,
  exercise_id uuid references public.exercises (id) on delete set null,
  sort_order integer not null default 0,
  metric_label text,
  metric_value text,
  notes text,
  created_at timestamptz not null default timezone('utc', now())
);

create index group_members_profile_idx on public.group_members (profile_id, status);
create index group_members_group_role_idx on public.group_members (group_id, role, status);
create index workouts_group_date_status_idx on public.workouts (group_id, workout_date, status);
create index workout_exercises_workout_sort_idx on public.workout_exercises (workout_id, sort_order);
create index result_entries_profile_idx on public.result_entries (profile_id, submitted_at desc);
create index result_entries_workout_idx on public.result_entries (workout_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(coalesce(new.email, ''), '@', 1))
  )
  on conflict (id) do update
    set email = excluded.email,
        display_name = coalesce(excluded.display_name, public.profiles.display_name),
        updated_at = timezone('utc', now());

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create or replace function public.current_user_is_group_member(target_group_id uuid)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.group_members gm
    where gm.group_id = target_group_id
      and gm.profile_id = auth.uid()
      and gm.status = 'active'
  );
$$;

create or replace function public.current_user_is_group_admin(target_group_id uuid)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.group_members gm
    where gm.group_id = target_group_id
      and gm.profile_id = auth.uid()
      and gm.status = 'active'
      and gm.role = 'admin'
  );
$$;

create or replace function public.current_user_is_any_admin()
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.group_members gm
    where gm.profile_id = auth.uid()
      and gm.status = 'active'
      and gm.role = 'admin'
  );
$$;

create or replace function public.current_user_shares_group_with_profile(target_profile_id uuid)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.group_members gm_self
    join public.group_members gm_target
      on gm_target.group_id = gm_self.group_id
    where gm_self.profile_id = auth.uid()
      and gm_self.status = 'active'
      and gm_target.profile_id = target_profile_id
      and gm_target.status = 'active'
  );
$$;

create or replace function public.current_user_can_read_workout(target_workout_id uuid)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workouts w
    join public.group_members gm
      on gm.group_id = w.group_id
    where w.id = target_workout_id
      and gm.profile_id = auth.uid()
      and gm.status = 'active'
      and (w.status = 'published' or gm.role = 'admin')
  );
$$;

create or replace function public.current_user_owns_result_entry(target_result_entry_id uuid)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.result_entries re
    where re.id = target_result_entry_id
      and re.profile_id = auth.uid()
  );
$$;

grant execute on function public.current_user_is_group_member(uuid) to authenticated;
grant execute on function public.current_user_is_group_admin(uuid) to authenticated;
grant execute on function public.current_user_is_any_admin() to authenticated;
grant execute on function public.current_user_shares_group_with_profile(uuid) to authenticated;
grant execute on function public.current_user_can_read_workout(uuid) to authenticated;
grant execute on function public.current_user_owns_result_entry(uuid) to authenticated;

create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.set_updated_at();

create trigger set_groups_updated_at
  before update on public.groups
  for each row execute procedure public.set_updated_at();

create trigger set_group_members_updated_at
  before update on public.group_members
  for each row execute procedure public.set_updated_at();

create trigger set_exercises_updated_at
  before update on public.exercises
  for each row execute procedure public.set_updated_at();

create trigger set_workouts_updated_at
  before update on public.workouts
  for each row execute procedure public.set_updated_at();

create trigger set_result_entries_updated_at
  before update on public.result_entries
  for each row execute procedure public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.exercises enable row level security;
alter table public.workouts enable row level security;
alter table public.workout_exercises enable row level security;
alter table public.result_entries enable row level security;
alter table public.exercise_logs enable row level security;

create policy "profiles_select_visible_group_members"
  on public.profiles
  for select
  to authenticated
  using (
    auth.uid() = id
    or public.current_user_shares_group_with_profile(id)
  );

create policy "profiles_insert_self"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

create policy "profiles_update_self"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "groups_select_member_groups"
  on public.groups
  for select
  to authenticated
  using (public.current_user_is_group_member(id));

create policy "group_members_select_own_or_admin"
  on public.group_members
  for select
  to authenticated
  using (
    profile_id = auth.uid()
    or (
      status = 'active'
      and public.current_user_is_group_member(group_id)
    )
    or public.current_user_is_group_admin(group_id)
  );

create policy "group_members_manage_admin"
  on public.group_members
  for all
  to authenticated
  using (public.current_user_is_group_admin(group_id))
  with check (public.current_user_is_group_admin(group_id));

create policy "exercises_select_published_or_admin"
  on public.exercises
  for select
  to authenticated
  using (
    status = 'published'
    or public.current_user_is_any_admin()
  );

create policy "exercises_manage_admin"
  on public.exercises
  for all
  to authenticated
  using (public.current_user_is_any_admin())
  with check (public.current_user_is_any_admin());

create policy "workouts_select_member_visible"
  on public.workouts
  for select
  to authenticated
  using (public.current_user_can_read_workout(id));

create policy "workouts_manage_group_admin"
  on public.workouts
  for all
  to authenticated
  using (public.current_user_is_group_admin(group_id))
  with check (public.current_user_is_group_admin(group_id));

create policy "workout_exercises_select_visible_workout"
  on public.workout_exercises
  for select
  to authenticated
  using (public.current_user_can_read_workout(workout_id));

create policy "workout_exercises_manage_group_admin"
  on public.workout_exercises
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.workouts w
      where w.id = workout_id
        and public.current_user_is_group_admin(w.group_id)
    )
  )
  with check (
    exists (
      select 1
      from public.workouts w
      where w.id = workout_id
        and public.current_user_is_group_admin(w.group_id)
    )
  );

create policy "result_entries_select_group_member"
  on public.result_entries
  for select
  to authenticated
  using (public.current_user_can_read_workout(workout_id));

create policy "result_entries_insert_self"
  on public.result_entries
  for insert
  to authenticated
  with check (
    profile_id = auth.uid()
    and exists (
      select 1
      from public.workouts w
      join public.group_members gm
        on gm.group_id = w.group_id
      where w.id = workout_id
        and gm.profile_id = auth.uid()
        and gm.status = 'active'
        and w.status = 'published'
    )
  );

create policy "result_entries_update_self"
  on public.result_entries
  for update
  to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

create policy "result_entries_delete_self"
  on public.result_entries
  for delete
  to authenticated
  using (profile_id = auth.uid());

create policy "exercise_logs_select_owner_or_visible_workout"
  on public.exercise_logs
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.result_entries re
      where re.id = result_entry_id
        and public.current_user_can_read_workout(re.workout_id)
    )
  );

create policy "exercise_logs_manage_owner"
  on public.exercise_logs
  for all
  to authenticated
  using (public.current_user_owns_result_entry(result_entry_id))
  with check (public.current_user_owns_result_entry(result_entry_id));
