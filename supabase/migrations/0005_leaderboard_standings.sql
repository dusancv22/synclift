-- Leaderboard standings function
-- Returns ranked group members with points for a given date range.
--
-- Scoring: per-workout rank → points (1st=10, 2nd=8, 3rd=6, 4th=5, 5th=4, 6th=3, 7th=2, 8th+=1)
-- Ties: DENSE_RANK — tied users get same points, next rank uses next tier
-- Direction: time = lower is better, everything else = higher is better

create or replace function public.get_leaderboard_standings(
  p_group_id uuid,
  p_from date,
  p_to date
)
returns table (
  profile_id uuid,
  display_name text,
  avatar_url text,
  total_points integer,
  workout_count integer,
  rank integer
)
language sql
security definer
set search_path = ''
stable
as $$
  with membership_check as (
    select 1
    from public.group_members gm
    where gm.group_id = p_group_id
      and gm.profile_id = auth.uid()
      and gm.status = 'active'
  ),
  eligible_workouts as (
    select w.id
    from public.workouts w
    where w.group_id = p_group_id
      and w.status = 'published'
      and w.workout_date >= p_from
      and w.workout_date <= p_to
      and exists (select 1 from membership_check)
  ),
  workout_results as (
    select
      re.workout_id,
      re.profile_id,
      re.score_type,
      re.primary_value
    from public.result_entries re
    join eligible_workouts ew on ew.id = re.workout_id
    where re.primary_value is not null
  ),
  workout_direction as (
    select
      workout_id,
      (mode() within group (order by score_type)) as dominant_score_type
    from workout_results
    group by workout_id
  ),
  ranked_per_workout as (
    select
      wr.workout_id,
      wr.profile_id,
      dense_rank() over (
        partition by wr.workout_id
        order by
          case when wd.dominant_score_type = 'time'
            then wr.primary_value
            else -wr.primary_value
          end asc nulls last
      )::integer as workout_rank
    from workout_results wr
    join workout_direction wd on wd.workout_id = wr.workout_id
  ),
  points_per_result as (
    select
      profile_id,
      workout_id,
      case workout_rank
        when 1 then 10
        when 2 then 8
        when 3 then 6
        when 4 then 5
        when 5 then 4
        when 6 then 3
        when 7 then 2
        else 1
      end as points
    from ranked_per_workout
  ),
  totals as (
    select
      ppr.profile_id,
      sum(ppr.points)::integer as total_points,
      count(distinct ppr.workout_id)::integer as workout_count
    from points_per_result ppr
    group by ppr.profile_id
  )
  select
    t.profile_id,
    p.display_name,
    p.avatar_url,
    t.total_points,
    t.workout_count,
    dense_rank() over (order by t.total_points desc)::integer as rank
  from totals t
  join public.profiles p on p.id = t.profile_id
  order by rank asc, p.display_name asc;
$$;

grant execute on function public.get_leaderboard_standings(uuid, date, date) to authenticated;
