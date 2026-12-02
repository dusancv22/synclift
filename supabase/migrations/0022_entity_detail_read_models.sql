create or replace function public.get_admin_workout_detail(
  p_workout_id uuid
)
returns table (
  workout_id uuid,
  group_id uuid,
  title text,
  description text,
  raw_text text,
  workout_date date,
  status public.workout_status,
  source_type public.workout_source,
  published_at timestamptz,
  created_at timestamptz,
  updated_at timestamptz,
  linked_exercise_count bigint,
  linked_result_count bigint,
  latest_result_at timestamptz,
  source_draft_id uuid,
  import_run_id uuid,
  linked_exercises jsonb
)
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
    return;
  end if;

  if not public.current_user_is_group_admin(v_group_id) then
    raise exception 'Only group admins can view workout detail.';
  end if;

  return query
  select
    w.id as workout_id,
    w.group_id,
    w.title,
    w.description,
    w.raw_text,
    w.workout_date,
    w.status,
    w.source_type,
    w.published_at,
    w.created_at,
    w.updated_at,
    coalesce(exercise_summary.linked_exercise_count, 0),
    coalesce(result_summary.linked_result_count, 0),
    result_summary.latest_result_at,
    draft_link.source_draft_id,
    draft_link.import_run_id,
    coalesce(exercise_summary.linked_exercises, '[]'::jsonb)
  from public.workouts w
  left join lateral (
    select
      count(*)::bigint as linked_exercise_count,
      coalesce(
        jsonb_agg(
          jsonb_build_object(
            'exercise_id', e.id,
            'canonical_name', e.canonical_name,
            'aliases', e.aliases,
            'exercise_status', e.status,
            'tutorial_url', e.tutorial_url,
            'notes', we.notes,
            'sort_order', we.sort_order
          )
          order by we.sort_order asc, e.canonical_name asc
        ),
        '[]'::jsonb
      ) as linked_exercises
    from public.workout_exercises we
    join public.exercises e
      on e.id = we.exercise_id
    where we.workout_id = w.id
  ) exercise_summary
    on true
  left join lateral (
    select
      count(*)::bigint as linked_result_count,
      max(re.submitted_at) as latest_result_at
    from public.result_entries re
    where re.workout_id = w.id
  ) result_summary
    on true
  left join lateral (
    select
      wd.id as source_draft_id,
      wd.import_run_id
    from public.workout_drafts wd
    where wd.published_workout_id = w.id
    order by wd.updated_at desc, wd.id desc
    limit 1
  ) draft_link
    on true
  where w.id = p_workout_id;
end;
$$;

create or replace function public.get_admin_exercise_detail(
  p_exercise_id uuid
)
returns table (
  exercise_id uuid,
  canonical_name text,
  aliases text[],
  description text,
  tutorial_url text,
  status public.exercise_status,
  created_at timestamptz,
  updated_at timestamptz,
  linked_workout_count bigint,
  published_workout_count bigint,
  draft_mapping_count bigint,
  unresolved_mapping_count bigint,
  recent_workouts jsonb
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.current_user_is_any_admin() then
    raise exception 'Only admins can view exercise detail.';
  end if;

  return query
  with target_exercise as (
    select e.*
    from public.exercises e
    where e.id = p_exercise_id
  ),
  workout_usage as (
    select
      count(distinct we.workout_id)::bigint as linked_workout_count,
      count(distinct we.workout_id) filter (
        where w.status = 'published'
      )::bigint as published_workout_count
    from public.workout_exercises we
    join public.workouts w
      on w.id = we.workout_id
    where we.exercise_id = p_exercise_id
  ),
  mapping_usage as (
    select
      count(*)::bigint as draft_mapping_count,
      count(*) filter (
        where mapping.mapping_status = 'unresolved'
      )::bigint as unresolved_mapping_count
    from public.workout_draft_exercise_mappings mapping
    where mapping.exercise_id = p_exercise_id
       or (
         mapping.exercise_id is null
         and mapping.mapping_status = 'unresolved'
         and exists (
           select 1
           from public.exercises ex
           where ex.id = p_exercise_id
             and public.normalize_workout_text(mapping.source_text)
               like '%' || public.normalize_workout_text(ex.canonical_name) || '%'
         )
       )
  ),
  recent_workouts as (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'workout_id', entry.workout_id,
          'title', entry.title,
          'workout_date', entry.workout_date,
          'status', entry.status,
          'source_type', entry.source_type
        )
        order by entry.workout_date desc, entry.workout_id asc
      ),
      '[]'::jsonb
    ) as items
    from (
      select
        w.id as workout_id,
        w.title,
        w.workout_date,
        w.status,
        w.source_type
      from public.workout_exercises we
      join public.workouts w
        on w.id = we.workout_id
      where we.exercise_id = p_exercise_id
      group by w.id, w.title, w.workout_date, w.status, w.source_type
      order by w.workout_date desc, w.id asc
      limit 5
    ) entry
  )
  select
    exercise.id as exercise_id,
    exercise.canonical_name,
    exercise.aliases,
    exercise.description,
    exercise.tutorial_url,
    exercise.status,
    exercise.created_at,
    exercise.updated_at,
    coalesce(workout_usage.linked_workout_count, 0),
    coalesce(workout_usage.published_workout_count, 0),
    coalesce(mapping_usage.draft_mapping_count, 0),
    coalesce(mapping_usage.unresolved_mapping_count, 0),
    recent_workouts.items
  from target_exercise exercise
  left join workout_usage
    on true
  left join mapping_usage
    on true
  left join recent_workouts
    on true;
end;
$$;

create or replace function public.get_group_member_detail(
  p_group_id uuid,
  p_profile_id uuid
)
returns table (
  profile_id uuid,
  group_id uuid,
  display_name text,
  email text,
  avatar_url text,
  is_active boolean,
  role public.group_role,
  status public.member_status,
  joined_at timestamptz,
  total_result_count bigint,
  unique_workout_count bigint,
  notes_count bigint,
  results_this_week_count bigint,
  first_result_at timestamptz,
  last_result_at timestamptz,
  top_score_type public.score_type,
  recent_results jsonb
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.current_user_is_group_admin(p_group_id) then
    raise exception 'Only group admins can view member detail.';
  end if;

  return query
  with member_stats as (
    select *
    from public.get_group_member_stats(p_group_id, p_profile_id)
  ),
  recent_results as (
    select
      coalesce(
        jsonb_agg(
          jsonb_build_object(
            'result_id', item.result_id,
            'workout_id', item.workout_id,
            'workout_title', item.workout_title,
            'workout_date', item.workout_date,
            'score_type', item.score_type,
            'score_display', item.score_display,
            'submitted_at', item.submitted_at
          )
          order by item.submitted_at desc, item.result_id asc
        ),
        '[]'::jsonb
      ) as items
    from (
      select
        re.id as result_id,
        re.workout_id,
        w.title as workout_title,
        w.workout_date,
        re.score_type,
        re.score_display,
        re.submitted_at
      from public.result_entries re
      join public.workouts w
        on w.id = re.workout_id
      where re.profile_id = p_profile_id
        and w.group_id = p_group_id
      order by re.submitted_at desc, re.id asc
      limit 5
    ) item
  )
  select
    member_stats.profile_id,
    member_stats.group_id,
    member_stats.display_name,
    member_stats.email,
    member_stats.avatar_url,
    member_stats.is_active,
    member_stats.role,
    member_stats.status,
    member_stats.joined_at,
    member_stats.total_result_count,
    member_stats.unique_workout_count,
    member_stats.notes_count,
    member_stats.results_this_week_count,
    member_stats.first_result_at,
    member_stats.last_result_at,
    member_stats.top_score_type,
    recent_results.items
  from member_stats
  cross join recent_results;
end;
$$;

grant execute on function public.get_admin_workout_detail(uuid) to authenticated;
grant execute on function public.get_admin_exercise_detail(uuid) to authenticated;
grant execute on function public.get_group_member_detail(uuid, uuid) to authenticated;
