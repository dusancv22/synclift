create or replace function public.get_primary_group_id_for_profile(
  p_profile_id uuid
)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select gm.group_id
  from public.group_members gm
  where gm.profile_id = p_profile_id
    and gm.status = 'active'
  order by
    case when gm.role = 'admin' then 0 else 1 end,
    gm.joined_at asc
  limit 1;
$$;

create or replace function public.get_profile_result_summary(
  p_group_id uuid,
  p_profile_id uuid,
  p_timezone text default 'Europe/Belgrade'
)
returns table (
  total_result_count bigint,
  unique_workout_count bigint,
  notes_count bigint,
  results_this_week_count bigint,
  first_result_at timestamptz,
  last_result_at timestamptz,
  top_score_type public.score_type
)
language sql
stable
security definer
set search_path = ''
as $$
  with scoped_results as (
    select
      re.workout_id,
      re.score_type,
      re.notes,
      re.submitted_at
    from public.result_entries re
    join public.workouts w
      on w.id = re.workout_id
    where re.profile_id = p_profile_id
      and (p_group_id is null or w.group_id = p_group_id)
  ),
  summary as (
    select
      count(*)::bigint as total_result_count,
      count(distinct workout_id)::bigint as unique_workout_count,
      count(*) filter (
        where nullif(trim(coalesce(notes, '')), '') is not null
      )::bigint as notes_count,
      count(*) filter (
        where timezone(coalesce(nullif(p_timezone, ''), 'Europe/Belgrade'), submitted_at)::date
          >= date_trunc(
            'week',
            timezone(
              coalesce(nullif(p_timezone, ''), 'Europe/Belgrade'),
              timezone('utc', now())
            )
          )::date
      )::bigint as results_this_week_count,
      min(submitted_at) as first_result_at,
      max(submitted_at) as last_result_at
    from scoped_results
  ),
  top_score as (
    select sr.score_type
    from scoped_results sr
    group by sr.score_type
    order by count(*) desc, sr.score_type asc
    limit 1
  )
  select
    summary.total_result_count,
    summary.unique_workout_count,
    summary.notes_count,
    summary.results_this_week_count,
    summary.first_result_at,
    summary.last_result_at,
    top_score.score_type
  from summary
  left join top_score
    on true;
$$;

create or replace function public.get_current_profile_stats(
  p_group_id uuid default null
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
  top_score_type public.score_type
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile_id uuid := auth.uid();
  v_group_id uuid;
  v_timezone text := 'Europe/Belgrade';
begin
  if v_profile_id is null then
    raise exception 'You must be signed in to view profile stats.';
  end if;

  v_group_id := coalesce(p_group_id, public.get_primary_group_id_for_profile(v_profile_id));

  if v_group_id is not null
    and not (
      public.current_user_is_group_member(v_group_id)
      or public.current_user_is_group_admin(v_group_id)
    ) then
    raise exception 'You can only view stats for your own active group.';
  end if;

  if v_group_id is not null then
    select g.timezone
    into v_timezone
    from public.groups g
    where g.id = v_group_id;
  end if;

  return query
  with member_context as (
    select
      p.id as profile_id,
      p.display_name,
      p.email,
      p.avatar_url,
      p.is_active,
      gm.group_id,
      gm.role,
      gm.status,
      gm.joined_at
    from public.profiles p
    left join public.group_members gm
      on gm.profile_id = p.id
     and gm.group_id = v_group_id
    where p.id = v_profile_id
  )
  select
    member_context.profile_id,
    member_context.group_id,
    member_context.display_name,
    member_context.email,
    member_context.avatar_url,
    member_context.is_active,
    member_context.role,
    member_context.status,
    member_context.joined_at,
    summary.total_result_count,
    summary.unique_workout_count,
    summary.notes_count,
    summary.results_this_week_count,
    summary.first_result_at,
    summary.last_result_at,
    summary.top_score_type
  from member_context
  cross join lateral public.get_profile_result_summary(
    v_group_id,
    v_profile_id,
    v_timezone
  ) summary;
end;
$$;

create or replace function public.get_group_member_stats(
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
  top_score_type public.score_type
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_timezone text := 'Europe/Belgrade';
begin
  if not public.current_user_is_group_admin(p_group_id) then
    raise exception 'Only group admins can view member stats.';
  end if;

  select g.timezone
  into v_timezone
  from public.groups g
  where g.id = p_group_id;

  return query
  with member_context as (
    select
      p.id as profile_id,
      p.display_name,
      p.email,
      p.avatar_url,
      p.is_active,
      gm.group_id,
      gm.role,
      gm.status,
      gm.joined_at
    from public.group_members gm
    join public.profiles p
      on p.id = gm.profile_id
    where gm.group_id = p_group_id
      and gm.profile_id = p_profile_id
  )
  select
    member_context.profile_id,
    member_context.group_id,
    member_context.display_name,
    member_context.email,
    member_context.avatar_url,
    member_context.is_active,
    member_context.role,
    member_context.status,
    member_context.joined_at,
    summary.total_result_count,
    summary.unique_workout_count,
    summary.notes_count,
    summary.results_this_week_count,
    summary.first_result_at,
    summary.last_result_at,
    summary.top_score_type
  from member_context
  cross join lateral public.get_profile_result_summary(
    p_group_id,
    p_profile_id,
    v_timezone
  ) summary;
end;
$$;

grant execute on function public.get_current_profile_stats(uuid) to authenticated;
grant execute on function public.get_group_member_stats(uuid, uuid) to authenticated;
