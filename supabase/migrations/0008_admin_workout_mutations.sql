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
  v_group_id uuid;
begin
  select w.group_id
  into v_group_id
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

  return p_workout_id;
end;
$$;

grant execute on function public.create_manual_workout(uuid, date, text, text, text, public.workout_status) to authenticated;
grant execute on function public.update_manual_workout(uuid, date, text, text, text) to authenticated;
grant execute on function public.set_workout_status(uuid, public.workout_status) to authenticated;
