drop function if exists public.upsert_current_user_result(
  uuid,
  public.score_type,
  text,
  numeric,
  numeric,
  text
);

create or replace function public.upsert_current_user_result(
  p_workout_id uuid,
  p_score_type public.score_type,
  p_score_display text,
  p_primary_value numeric default null,
  p_secondary_value numeric default null,
  p_notes text default null
)
returns public.result_entries
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile_id uuid := auth.uid();
  v_workout public.workouts%rowtype;
  v_existing public.result_entries%rowtype;
  v_result public.result_entries%rowtype;
  v_score_display text := nullif(btrim(coalesce(p_score_display, '')), '');
  v_notes text := nullif(btrim(coalesce(p_notes, '')), '');
  v_primary numeric := p_primary_value;
  v_secondary numeric := p_secondary_value;
begin
  if v_profile_id is null then
    raise exception 'You must be signed in to log a result.';
  end if;

  select *
  into v_workout
  from public.workouts
  where id = p_workout_id;

  if not found then
    raise exception 'Workout not found.';
  end if;

  if v_workout.status <> 'published' then
    raise exception 'Only published workouts can accept results.';
  end if;

  if not exists (
    select 1
    from public.group_members gm
    where gm.group_id = v_workout.group_id
      and gm.profile_id = v_profile_id
      and gm.status = 'active'
  ) then
    raise exception 'You must be an active group member to log a result.';
  end if;

  if v_score_display is null then
    raise exception 'Result display cannot be blank.';
  end if;

  case p_score_type
    when 'time' then
      if v_primary is null or v_primary <= 0 then
        raise exception 'Time results require a positive primary value.';
      end if;
      if v_secondary is not null then
        raise exception 'Time results cannot include a secondary value.';
      end if;

    when 'rounds_reps' then
      v_primary := coalesce(v_primary, 0);
      v_secondary := coalesce(v_secondary, 0);

      if v_primary < 0 or v_secondary < 0 then
        raise exception 'Rounds + reps results cannot contain negative values.';
      end if;

      if v_primary = 0 and v_secondary = 0 then
        raise exception 'Rounds + reps results must include at least one positive value.';
      end if;

    when 'weight', 'reps', 'distance', 'points' then
      if v_primary is null or v_primary <= 0 then
        raise exception 'This score type requires a positive primary value.';
      end if;
      if v_secondary is not null then
        raise exception 'This score type cannot include a secondary value.';
      end if;

    when 'other' then
      if v_secondary is not null then
        raise exception 'Other score types cannot include a secondary value.';
      end if;

    else
      raise exception 'Unsupported score type.';
  end case;

  select *
  into v_existing
  from public.result_entries re
  where re.workout_id = p_workout_id
    and re.profile_id = v_profile_id;

  if found then
    update public.result_entries
    set score_type = p_score_type,
        score_display = v_score_display,
        primary_value = v_primary,
        secondary_value = v_secondary,
        notes = v_notes
    where id = v_existing.id
    returning * into v_result;
  else
    insert into public.result_entries (
      workout_id,
      profile_id,
      score_type,
      score_display,
      primary_value,
      secondary_value,
      notes
    )
    values (
      p_workout_id,
      v_profile_id,
      p_score_type,
      v_score_display,
      v_primary,
      v_secondary,
      v_notes
    )
    returning * into v_result;
  end if;

  return v_result;
end;
$$;

grant execute on function public.upsert_current_user_result(
  uuid,
  public.score_type,
  text,
  numeric,
  numeric,
  text
) to authenticated;

drop policy if exists "result_entries_update_self" on public.result_entries;

create policy "result_entries_update_self"
  on public.result_entries
  for update
  to authenticated
  using (
    profile_id = (select auth.uid())
    and exists (
      select 1
      from public.workouts w
      join public.group_members gm
        on gm.group_id = w.group_id
      where w.id = workout_id
        and gm.profile_id = (select auth.uid())
        and gm.status = 'active'
        and w.status = 'published'
    )
  )
  with check (
    profile_id = (select auth.uid())
    and exists (
      select 1
      from public.workouts w
      join public.group_members gm
        on gm.group_id = w.group_id
      where w.id = workout_id
        and gm.profile_id = (select auth.uid())
        and gm.status = 'active'
        and w.status = 'published'
    )
  );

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
      re.primary_value,
      re.secondary_value
    from public.result_entries re
    join eligible_workouts ew on ew.id = re.workout_id
    where re.primary_value is not null
       or re.secondary_value is not null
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
          end asc nulls last,
          case when wd.dominant_score_type = 'rounds_reps'
            then -coalesce(wr.primary_value, 0)
          end asc nulls last,
          case when wd.dominant_score_type = 'rounds_reps'
            then -coalesce(wr.secondary_value, 0)
          end asc nulls last,
          case when wd.dominant_score_type not in ('time', 'rounds_reps')
            then -wr.primary_value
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
