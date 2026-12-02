create or replace function public.replace_workout_exercises(
  p_workout_id uuid,
  p_links jsonb default '[]'::jsonb
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_group_id uuid;
  v_normalized_links jsonb;
  v_inserted_count integer := 0;
begin
  select w.group_id
  into v_group_id
  from public.workouts w
  where w.id = p_workout_id;

  if not found then
    raise exception 'Workout not found.';
  end if;

  if not public.current_user_is_group_admin(v_group_id) then
    raise exception 'Only group admins can manage workout exercises.';
  end if;

  v_normalized_links := coalesce(p_links, '[]'::jsonb);

  if jsonb_typeof(v_normalized_links) <> 'array' then
    raise exception 'Workout exercise links must be a JSON array.';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(v_normalized_links) as item(value)
    where jsonb_typeof(item.value) <> 'object'
       or trim(coalesce(item.value ->> 'exercise_id', '')) = ''
  ) then
    raise exception 'Each workout exercise link must include exercise_id.';
  end if;

  if exists (
    select 1
    from (
      select trim(item.value ->> 'exercise_id') as exercise_id_text
      from jsonb_array_elements(v_normalized_links) as item(value)
    ) requested
    left join public.exercises e
      on e.id = requested.exercise_id_text::uuid
    where e.id is null
  ) then
    raise exception 'Workout exercise links contain an unknown exercise.';
  end if;

  delete from public.workout_exercises
  where workout_id = p_workout_id;

  with ordered_links as (
    select
      trim(item.value ->> 'exercise_id')::uuid as exercise_id,
      nullif(trim(coalesce(item.value ->> 'notes', '')), '') as notes,
      ordinality - 1 as sort_order
    from jsonb_array_elements(v_normalized_links) with ordinality as item(value, ordinality)
  ),
  deduped_links as (
    select distinct on (exercise_id)
      exercise_id,
      notes,
      sort_order
    from ordered_links
    order by exercise_id, sort_order asc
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
      deduped_links.exercise_id,
      deduped_links.notes,
      row_number() over (order by deduped_links.sort_order asc, deduped_links.exercise_id asc) - 1
    from deduped_links
    order by deduped_links.sort_order asc, deduped_links.exercise_id asc
    returning 1
  )
  select count(*)::integer
  into v_inserted_count
  from inserted;

  perform public.log_admin_activity_event(
    v_group_id,
    'workout_exercises_replaced',
    'workout',
    p_workout_id,
    jsonb_build_object(
      'linked_exercise_count', coalesce(v_inserted_count, 0),
      'links', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object(
              'exercise_id', we.exercise_id,
              'notes', we.notes,
              'sort_order', we.sort_order
            )
            order by we.sort_order asc, we.id asc
          ),
          '[]'::jsonb
        )
        from public.workout_exercises we
        where we.workout_id = p_workout_id
      )
    )
  );

  return coalesce(v_inserted_count, 0);
end;
$$;

grant execute on function public.replace_workout_exercises(uuid, jsonb) to authenticated;
