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
  v_title text := trim(coalesce(p_title, ''));
begin
  if not public.current_user_is_group_admin(p_group_id) then
    raise exception 'Only group admins can create workouts.';
  end if;

  if v_title = '' then
    raise exception 'Workout title is required.';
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
    v_title,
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
  end if;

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
  v_title text := trim(coalesce(p_title, ''));
begin
  select w.group_id
  into v_group_id
  from public.workouts w
  where w.id = p_workout_id;

  if not found then
    raise exception 'Workout not found.';
  end if;

  if not public.current_user_is_group_admin(v_group_id) then
    raise exception 'Only group admins can update workouts.';
  end if;

  if v_title = '' then
    raise exception 'Workout title is required.';
  end if;

  update public.workouts
  set
    workout_date = p_workout_date,
    title = v_title,
    description = nullif(trim(coalesce(p_description, '')), ''),
    raw_text = nullif(trim(coalesce(p_raw_text, '')), ''),
    updated_by = auth.uid(),
    updated_at = timezone('utc', now())
  where id = p_workout_id;

  if coalesce(trim(coalesce(p_raw_text, '')), '') <> '' then
    perform public.refresh_workout_exercises_from_text(p_workout_id, p_raw_text);
  else
    delete from public.workout_exercises
    where workout_id = p_workout_id;
  end if;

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
  v_workout public.workouts%rowtype;
begin
  select *
  into v_workout
  from public.workouts w
  where w.id = p_workout_id;

  if not found then
    raise exception 'Workout not found.';
  end if;

  if not public.current_user_is_group_admin(v_workout.group_id) then
    raise exception 'Only group admins can change workout status.';
  end if;

  if v_workout.status = p_status then
    return p_workout_id;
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
  v_tutorial_url text := nullif(trim(coalesce(p_tutorial_url, '')), '');
begin
  if not public.current_user_is_any_admin() then
    raise exception 'Only admins can create exercises.';
  end if;

  v_canonical_name := trim(coalesce(p_canonical_name, ''));

  if v_canonical_name = '' then
    raise exception 'Exercise name is required.';
  end if;

  if v_tutorial_url is not null and v_tutorial_url !~* '^https?://' then
    raise exception 'Tutorial URL must start with http:// or https://';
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
    v_tutorial_url,
    p_status,
    auth.uid(),
    auth.uid()
  )
  returning id into v_exercise_id;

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
  v_tutorial_url text := nullif(trim(coalesce(p_tutorial_url, '')), '');
begin
  if not public.current_user_is_any_admin() then
    raise exception 'Only admins can update exercises.';
  end if;

  if not exists (
    select 1
    from public.exercises e
    where e.id = p_exercise_id
  ) then
    raise exception 'Exercise not found.';
  end if;

  v_canonical_name := trim(coalesce(p_canonical_name, ''));

  if v_canonical_name = '' then
    raise exception 'Exercise name is required.';
  end if;

  if v_tutorial_url is not null and v_tutorial_url !~* '^https?://' then
    raise exception 'Tutorial URL must start with http:// or https://';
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
    tutorial_url = v_tutorial_url,
    updated_by = auth.uid(),
    updated_at = timezone('utc', now())
  where id = p_exercise_id;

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
  v_status public.exercise_status;
begin
  if not public.current_user_is_any_admin() then
    raise exception 'Only admins can change exercise status.';
  end if;

  select e.status
  into v_status
  from public.exercises e
  where e.id = p_exercise_id;

  if not found then
    raise exception 'Exercise not found.';
  end if;

  if v_status = p_status then
    return p_exercise_id;
  end if;

  update public.exercises
  set
    status = p_status,
    updated_by = auth.uid(),
    updated_at = timezone('utc', now())
  where id = p_exercise_id;

  return p_exercise_id;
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

  if v_member.role = p_role then
    return p_profile_id;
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

  if v_member.status = p_status then
    return p_profile_id;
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

  return p_profile_id;
end;
$$;
