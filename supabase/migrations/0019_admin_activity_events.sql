create table public.admin_activity_events (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  actor_profile_id uuid references public.profiles (id) on delete set null,
  event_type text not null,
  entity_type text not null,
  entity_id uuid,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index admin_activity_events_group_created_idx
  on public.admin_activity_events (group_id, created_at desc);

create index admin_activity_events_entity_created_idx
  on public.admin_activity_events (entity_type, entity_id, created_at desc);

create index admin_activity_events_group_event_type_idx
  on public.admin_activity_events (group_id, event_type, created_at desc);

alter table public.admin_activity_events enable row level security;

create policy "admin_activity_events_admin_read"
  on public.admin_activity_events
  for select
  to authenticated
  using (public.current_user_is_group_admin(group_id));

create or replace function public.get_current_admin_activity_group_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select gm.group_id
  from public.group_members gm
  where gm.profile_id = auth.uid()
    and gm.role = 'admin'
    and gm.status = 'active'
  order by gm.joined_at asc
  limit 1;
$$;

create or replace function public.log_admin_activity_event(
  p_group_id uuid default null,
  p_event_type text default null,
  p_entity_type text default null,
  p_entity_id uuid default null,
  p_payload jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_group_id uuid;
  v_event_id uuid;
begin
  if not public.current_user_is_any_admin() then
    raise exception 'Only admins can log activity events.';
  end if;

  v_group_id := coalesce(p_group_id, public.get_current_admin_activity_group_id());

  if v_group_id is null then
    raise exception 'Admin activity requires a group context.';
  end if;

  if not public.current_user_is_group_admin(v_group_id) then
    raise exception 'Only group admins can log activity events.';
  end if;

  if trim(coalesce(p_event_type, '')) = '' then
    raise exception 'Admin activity event_type is required.';
  end if;

  if trim(coalesce(p_entity_type, '')) = '' then
    raise exception 'Admin activity entity_type is required.';
  end if;

  insert into public.admin_activity_events (
    group_id,
    actor_profile_id,
    event_type,
    entity_type,
    entity_id,
    payload
  )
  values (
    v_group_id,
    auth.uid(),
    trim(coalesce(p_event_type, '')),
    trim(coalesce(p_entity_type, '')),
    p_entity_id,
    coalesce(p_payload, '{}'::jsonb)
  )
  returning id into v_event_id;

  return v_event_id;
end;
$$;

create or replace function public.list_admin_activity_events(
  p_group_id uuid,
  p_limit integer default 50,
  p_before timestamptz default null
)
returns table (
  event_id uuid,
  group_id uuid,
  actor_profile_id uuid,
  actor_display_name text,
  actor_email text,
  event_type text,
  entity_type text,
  entity_id uuid,
  payload jsonb,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_limit integer;
begin
  if not public.current_user_is_group_admin(p_group_id) then
    raise exception 'Only group admins can view admin activity.';
  end if;

  v_limit := least(greatest(coalesce(p_limit, 50), 1), 100);

  return query
  select
    event.id,
    event.group_id,
    event.actor_profile_id,
    profile.display_name,
    profile.email,
    event.event_type,
    event.entity_type,
    event.entity_id,
    event.payload,
    event.created_at
  from public.admin_activity_events event
  left join public.profiles profile
    on profile.id = event.actor_profile_id
  where event.group_id = p_group_id
    and (p_before is null or event.created_at < p_before)
  order by event.created_at desc, event.id desc
  limit v_limit;
end;
$$;

create or replace function public.list_entity_admin_activity(
  p_group_id uuid,
  p_entity_type text,
  p_entity_id uuid,
  p_limit integer default 50
)
returns table (
  event_id uuid,
  group_id uuid,
  actor_profile_id uuid,
  actor_display_name text,
  actor_email text,
  event_type text,
  entity_type text,
  entity_id uuid,
  payload jsonb,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_limit integer;
begin
  if not public.current_user_is_group_admin(p_group_id) then
    raise exception 'Only group admins can view entity activity.';
  end if;

  v_limit := least(greatest(coalesce(p_limit, 50), 1), 100);

  return query
  select
    event.id,
    event.group_id,
    event.actor_profile_id,
    profile.display_name,
    profile.email,
    event.event_type,
    event.entity_type,
    event.entity_id,
    event.payload,
    event.created_at
  from public.admin_activity_events event
  left join public.profiles profile
    on profile.id = event.actor_profile_id
  where event.group_id = p_group_id
    and event.entity_type = trim(coalesce(p_entity_type, ''))
    and event.entity_id = p_entity_id
  order by event.created_at desc, event.id desc
  limit v_limit;
end;
$$;

create or replace function public.create_manual_workout(
  p_group_id uuid,
  p_workout_date date,
  p_title text,
  p_description text default null,
  p_raw_text text default null,
  p_status public.workout_status default 'draft'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_workout_id uuid;
  v_linked_count integer := 0;
begin
  if not public.current_user_is_group_admin(p_group_id) then
    raise exception 'Only group admins can create workouts.';
  end if;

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
    p_group_id,
    p_workout_date,
    trim(p_title),
    nullif(trim(coalesce(p_description, '')), ''),
    nullif(trim(coalesce(p_raw_text, '')), ''),
    'manual',
    p_status,
    case when p_status = 'published' then timezone('utc', now()) else null end,
    auth.uid(),
    auth.uid()
  )
  returning id into v_workout_id;

  if coalesce(trim(coalesce(p_raw_text, '')), '') <> '' then
    perform public.refresh_workout_exercises_from_text(v_workout_id, p_raw_text);

    select count(*)::integer
    into v_linked_count
    from public.workout_exercises
    where workout_id = v_workout_id;
  end if;

  perform public.log_admin_activity_event(
    p_group_id,
    'workout_created',
    'workout',
    v_workout_id,
    jsonb_build_object(
      'title', trim(p_title),
      'workout_date', p_workout_date,
      'status', p_status,
      'source_type', 'manual',
      'has_raw_text', coalesce(trim(coalesce(p_raw_text, '')), '') <> '',
      'linked_exercise_count', coalesce(v_linked_count, 0)
    )
  );

  return v_workout_id;
end;
$$;

create or replace function public.update_manual_workout(
  p_workout_id uuid,
  p_workout_date date,
  p_title text,
  p_description text default null,
  p_raw_text text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_group_id uuid;
  v_previous_title text;
  v_previous_workout_date date;
  v_linked_count integer := 0;
begin
  select w.group_id
       , w.title
       , w.workout_date
  into v_group_id
     , v_previous_title
     , v_previous_workout_date
  from public.workouts w
  where w.id = p_workout_id;

  if not found then
    raise exception 'Workout not found.';
  end if;

  if not public.current_user_is_group_admin(v_group_id) then
    raise exception 'Only group admins can update workouts.';
  end if;

  update public.workouts
  set
    workout_date = p_workout_date,
    title = trim(p_title),
    description = nullif(trim(coalesce(p_description, '')), ''),
    raw_text = nullif(trim(coalesce(p_raw_text, '')), ''),
    updated_by = auth.uid(),
    updated_at = timezone('utc', now())
  where id = p_workout_id;

  if coalesce(trim(coalesce(p_raw_text, '')), '') <> '' then
    perform public.refresh_workout_exercises_from_text(p_workout_id, p_raw_text);

    select count(*)::integer
    into v_linked_count
    from public.workout_exercises
    where workout_id = p_workout_id;
  else
    delete from public.workout_exercises
    where workout_id = p_workout_id;
  end if;

  perform public.log_admin_activity_event(
    v_group_id,
    'workout_updated',
    'workout',
    p_workout_id,
    jsonb_build_object(
      'previous_title', v_previous_title,
      'title', trim(p_title),
      'previous_workout_date', v_previous_workout_date,
      'workout_date', p_workout_date,
      'has_raw_text', coalesce(trim(coalesce(p_raw_text, '')), '') <> '',
      'linked_exercise_count', coalesce(v_linked_count, 0)
    )
  );

  return p_workout_id;
end;
$$;

create or replace function public.set_workout_status(
  p_workout_id uuid,
  p_status public.workout_status
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_group_id uuid;
  v_previous_status public.workout_status;
begin
  select w.group_id
       , w.status
  into v_group_id
     , v_previous_status
  from public.workouts w
  where w.id = p_workout_id;

  if not found then
    raise exception 'Workout not found.';
  end if;

  if not public.current_user_is_group_admin(v_group_id) then
    raise exception 'Only group admins can change workout status.';
  end if;

  update public.workouts
  set
    status = p_status,
    published_at = case
      when p_status = 'published' then coalesce(published_at, timezone('utc', now()))
      else published_at
    end,
    updated_by = auth.uid(),
    updated_at = timezone('utc', now())
  where id = p_workout_id;

  perform public.log_admin_activity_event(
    v_group_id,
    'workout_status_changed',
    'workout',
    p_workout_id,
    jsonb_build_object(
      'previous_status', v_previous_status,
      'status', p_status
    )
  );

  return p_workout_id;
end;
$$;

create or replace function public.create_exercise(
  p_canonical_name text,
  p_aliases text[] default '{}',
  p_description text default null,
  p_tutorial_url text default null,
  p_status public.exercise_status default 'draft'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_exercise_id uuid;
  v_canonical_name text;
begin
  if not public.current_user_is_any_admin() then
    raise exception 'Only admins can create exercises.';
  end if;

  v_canonical_name := trim(coalesce(p_canonical_name, ''));

  if v_canonical_name = '' then
    raise exception 'Exercise name is required.';
  end if;

  insert into public.exercises (
    canonical_name,
    aliases,
    description,
    tutorial_url,
    status,
    created_by,
    updated_by
  )
  values (
    v_canonical_name,
    coalesce((
      select array_agg(alias_value order by lower(alias_value), alias_value)
      from (
        select distinct trim(alias_item) as alias_value
        from unnest(coalesce(p_aliases, array[]::text[])) as alias_item
        where trim(alias_item) <> ''
          and lower(trim(alias_item)) <> lower(v_canonical_name)
      ) cleaned
    ), array[]::text[]),
    nullif(trim(coalesce(p_description, '')), ''),
    nullif(trim(coalesce(p_tutorial_url, '')), ''),
    p_status,
    auth.uid(),
    auth.uid()
  )
  returning id into v_exercise_id;

  perform public.log_admin_activity_event(
    null,
    'exercise_created',
    'exercise',
    v_exercise_id,
    jsonb_build_object(
      'canonical_name', v_canonical_name,
      'status', p_status,
      'alias_count', coalesce(array_length(p_aliases, 1), 0)
    )
  );

  return v_exercise_id;
end;
$$;

create or replace function public.update_exercise(
  p_exercise_id uuid,
  p_canonical_name text,
  p_aliases text[] default '{}',
  p_description text default null,
  p_tutorial_url text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_canonical_name text;
  v_previous_name text;
begin
  if not public.current_user_is_any_admin() then
    raise exception 'Only admins can update exercises.';
  end if;

  select e.canonical_name
  into v_previous_name
  from public.exercises e
  where e.id = p_exercise_id;

  if not found then
    raise exception 'Exercise not found.';
  end if;

  v_canonical_name := trim(coalesce(p_canonical_name, ''));

  if v_canonical_name = '' then
    raise exception 'Exercise name is required.';
  end if;

  update public.exercises
  set
    canonical_name = v_canonical_name,
    aliases = coalesce((
      select array_agg(alias_value order by lower(alias_value), alias_value)
      from (
        select distinct trim(alias_item) as alias_value
        from unnest(coalesce(p_aliases, array[]::text[])) as alias_item
        where trim(alias_item) <> ''
          and lower(trim(alias_item)) <> lower(v_canonical_name)
      ) cleaned
    ), array[]::text[]),
    description = nullif(trim(coalesce(p_description, '')), ''),
    tutorial_url = nullif(trim(coalesce(p_tutorial_url, '')), ''),
    updated_by = auth.uid(),
    updated_at = timezone('utc', now())
  where id = p_exercise_id;

  perform public.log_admin_activity_event(
    null,
    'exercise_updated',
    'exercise',
    p_exercise_id,
    jsonb_build_object(
      'previous_canonical_name', v_previous_name,
      'canonical_name', v_canonical_name,
      'alias_count', coalesce(array_length(p_aliases, 1), 0)
    )
  );

  return p_exercise_id;
end;
$$;

create or replace function public.set_exercise_status(
  p_exercise_id uuid,
  p_status public.exercise_status
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_previous_status public.exercise_status;
begin
  if not public.current_user_is_any_admin() then
    raise exception 'Only admins can change exercise status.';
  end if;

  select e.status
  into v_previous_status
  from public.exercises e
  where e.id = p_exercise_id;

  if not found then
    raise exception 'Exercise not found.';
  end if;

  update public.exercises
  set
    status = p_status,
    updated_by = auth.uid(),
    updated_at = timezone('utc', now())
  where id = p_exercise_id;

  perform public.log_admin_activity_event(
    null,
    'exercise_status_changed',
    'exercise',
    p_exercise_id,
    jsonb_build_object(
      'previous_status', v_previous_status,
      'status', p_status
    )
  );

  return p_exercise_id;
end;
$$;

create or replace function public.review_workout_draft(
  p_draft_id uuid,
  p_review_status text,
  p_review_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_draft public.workout_drafts%rowtype;
  v_now timestamptz := timezone('utc', now());
  v_review_status text;
begin
  v_review_status := lower(trim(coalesce(p_review_status, '')));

  if v_review_status not in ('approved', 'rejected') then
    raise exception 'Review status must be approved or rejected.';
  end if;

  select *
  into v_draft
  from public.workout_drafts wd
  where wd.id = p_draft_id;

  if not found then
    raise exception 'Workout draft not found.';
  end if;

  if not public.current_user_is_group_admin(v_draft.group_id) then
    raise exception 'Only group admins can review workout drafts.';
  end if;

  update public.workout_drafts
  set
    review_status = v_review_status,
    review_notes = nullif(trim(coalesce(p_review_notes, '')), ''),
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

  perform public.log_admin_activity_event(
    v_draft.group_id,
    'draft_reviewed',
    'workout_draft',
    v_draft.id,
    jsonb_build_object(
      'review_status', v_review_status,
      'import_run_id', v_draft.import_run_id,
      'has_review_notes', nullif(trim(coalesce(p_review_notes, '')), '') is not null
    )
  );

  return v_draft.id;
end;
$$;

create or replace function public.update_group_member_role(
  p_group_id uuid,
  p_profile_id uuid,
  p_role public.group_role
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member public.group_members%rowtype;
  v_active_admin_count integer;
begin
  if not public.current_user_is_group_admin(p_group_id) then
    raise exception 'Only group admins can update member roles.';
  end if;

  select *
  into v_member
  from public.group_members gm
  where gm.group_id = p_group_id
    and gm.profile_id = p_profile_id;

  if not found then
    raise exception 'Group member not found.';
  end if;

  if v_member.role = 'admin'
    and v_member.status = 'active'
    and p_role <> 'admin' then
    select count(*)::integer
    into v_active_admin_count
    from public.group_members gm
    where gm.group_id = p_group_id
      and gm.role = 'admin'
      and gm.status = 'active';

    if v_active_admin_count <= 1 then
      raise exception 'Group must keep at least one active admin.';
    end if;
  end if;

  update public.group_members
  set
    role = p_role,
    updated_at = timezone('utc', now())
  where group_id = p_group_id
    and profile_id = p_profile_id;

  perform public.log_admin_activity_event(
    p_group_id,
    'member_role_updated',
    'group_member',
    p_profile_id,
    jsonb_build_object(
      'previous_role', v_member.role,
      'next_role', p_role,
      'previous_status', v_member.status
    )
  );

  return p_profile_id;
end;
$$;

create or replace function public.update_group_member_status(
  p_group_id uuid,
  p_profile_id uuid,
  p_status public.member_status
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member public.group_members%rowtype;
  v_active_admin_count integer;
begin
  if not public.current_user_is_group_admin(p_group_id) then
    raise exception 'Only group admins can update member status.';
  end if;

  select *
  into v_member
  from public.group_members gm
  where gm.group_id = p_group_id
    and gm.profile_id = p_profile_id;

  if not found then
    raise exception 'Group member not found.';
  end if;

  if v_member.role = 'admin'
    and v_member.status = 'active'
    and p_status <> 'active' then
    select count(*)::integer
    into v_active_admin_count
    from public.group_members gm
    where gm.group_id = p_group_id
      and gm.role = 'admin'
      and gm.status = 'active';

    if v_active_admin_count <= 1 then
      raise exception 'Group must keep at least one active admin.';
    end if;
  end if;

  update public.group_members
  set
    status = p_status,
    updated_at = timezone('utc', now())
  where group_id = p_group_id
    and profile_id = p_profile_id;

  perform public.log_admin_activity_event(
    p_group_id,
    'member_status_updated',
    'group_member',
    p_profile_id,
    jsonb_build_object(
      'previous_role', v_member.role,
      'previous_status', v_member.status,
      'next_status', p_status
    )
  );

  return p_profile_id;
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
  v_refreshed_count integer;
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

  v_refreshed_count := public.refresh_draft_exercise_mappings_internal(p_draft_id);

  perform public.log_admin_activity_event(
    v_group_id,
    'draft_mappings_refreshed',
    'workout_draft',
    p_draft_id,
    jsonb_build_object('refreshed_count', v_refreshed_count)
  );

  return v_refreshed_count;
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

  perform public.log_admin_activity_event(
    v_mapping.group_id,
    'draft_mapping_updated',
    'draft_exercise_mapping',
    p_mapping_id,
    jsonb_build_object(
      'draft_id', v_mapping.draft_id,
      'previous_status', v_mapping.mapping_status,
      'mapping_status', p_mapping_status,
      'previous_exercise_id', v_mapping.exercise_id,
      'exercise_id', p_exercise_id,
      'source_text', v_mapping.source_text
    )
  );

  return p_mapping_id;
end;
$$;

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

    select count(*)::integer
    into v_linked_count
    from public.workout_exercises
    where workout_id = v_workout_id;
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

  perform public.log_admin_activity_event(
    v_draft.group_id,
    'draft_published',
    'workout_draft',
    v_draft.id,
    jsonb_build_object(
      'published_workout_id', v_workout_id,
      'import_run_id', v_draft.import_run_id,
      'linked_exercise_count', coalesce(v_linked_count, 0)
    )
  );

  return v_workout_id;
end;
$$;

revoke all on function public.get_current_admin_activity_group_id() from public, anon, authenticated;
revoke all on function public.log_admin_activity_event(uuid, text, text, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.list_admin_activity_events(uuid, integer, timestamptz) to authenticated;
grant execute on function public.list_entity_admin_activity(uuid, text, uuid, integer) to authenticated;
