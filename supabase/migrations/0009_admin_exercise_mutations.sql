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
begin
  if not public.current_user_is_any_admin() then
    raise exception 'Only admins can change exercise status.';
  end if;

  if not exists (
    select 1
    from public.exercises e
    where e.id = p_exercise_id
  ) then
    raise exception 'Exercise not found.';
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

grant execute on function public.create_exercise(text, text[], text, text, public.exercise_status) to authenticated;
grant execute on function public.update_exercise(uuid, text, text[], text, text) to authenticated;
grant execute on function public.set_exercise_status(uuid, public.exercise_status) to authenticated;
