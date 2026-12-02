create or replace function public.get_admin_attention_feed(
  p_group_id uuid
)
returns table (
  item_key text,
  severity text,
  kind text,
  title text,
  message text,
  href text,
  entity_type text,
  entity_id uuid,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.current_user_is_group_admin(p_group_id) then
    raise exception 'Only group admins can view admin attention feed.';
  end if;

  return query
  with dashboard as (
    select *
    from public.get_admin_dashboard_stats(p_group_id)
  ),
  latest_pending_draft as (
    select wd.id, wd.updated_at
    from public.workout_drafts wd
    where wd.group_id = p_group_id
      and wd.review_status = 'pending_review'
    order by wd.updated_at desc, wd.id desc
    limit 1
  ),
  latest_unresolved_mapping as (
    select mapping.draft_id, max(mapping.updated_at) as updated_at
    from public.workout_draft_exercise_mappings mapping
    where mapping.group_id = p_group_id
      and mapping.mapping_status = 'unresolved'
    group by mapping.draft_id
    order by max(mapping.updated_at) desc, mapping.draft_id desc
    limit 1
  ),
  latest_pending_run as (
    select ir.id, ir.started_at
    from public.ocr_import_runs ir
    where ir.group_id = p_group_id
      and ir.status = 'pending_review'
    order by ir.started_at desc, ir.id desc
    limit 1
  )
  select *
  from (
    select
      'pending-drafts'::text as item_key,
      'warning'::text as severity,
      'ocr_review'::text as kind,
      'Draft review queue needs attention'::text as title,
      format(
        '%s draft%s still need review before they can be published.',
        dashboard.pending_draft_count,
        case when dashboard.pending_draft_count = 1 then '' else 's' end
      )::text as message,
      coalesce('/admin/review-ocr/' || latest_pending_draft.id::text, '/admin/review-ocr')::text as href,
      'workout_draft'::text as entity_type,
      latest_pending_draft.id as entity_id,
      coalesce(latest_pending_draft.updated_at, timezone('utc', now())) as created_at
    from dashboard
    left join latest_pending_draft
      on true
    where dashboard.pending_draft_count > 0

    union all

    select
      'unresolved-mappings'::text,
      'danger'::text,
      'exercise_mapping'::text,
      'Exercise mappings need review'::text,
      format(
        '%s unresolved mapping%s remain across %s draft%s.',
        dashboard.unresolved_mapping_count,
        case when dashboard.unresolved_mapping_count = 1 then '' else 's' end,
        dashboard.unresolved_draft_count,
        case when dashboard.unresolved_draft_count = 1 then '' else 's' end
      )::text,
      coalesce('/admin/mappings/' || latest_unresolved_mapping.draft_id::text, '/admin/imports')::text,
      'workout_draft'::text,
      latest_unresolved_mapping.draft_id,
      coalesce(latest_unresolved_mapping.updated_at, timezone('utc', now()))
    from dashboard
    left join latest_unresolved_mapping
      on true
    where dashboard.unresolved_mapping_count > 0

    union all

    select
      'pending-import-runs'::text,
      'warning'::text,
      'import_run'::text,
      'Import runs are waiting on review'::text,
      format(
        '%s import run%s still need draft review or publish decisions.',
        dashboard.pending_import_run_count,
        case when dashboard.pending_import_run_count = 1 then '' else 's' end
      )::text,
      coalesce('/admin/imports/' || latest_pending_run.id::text, '/admin/imports')::text,
      'ocr_import_run'::text,
      latest_pending_run.id,
      coalesce(latest_pending_run.started_at, timezone('utc', now()))
    from dashboard
    left join latest_pending_run
      on true
    where dashboard.pending_import_run_count > 0

    union all

    select
      'no-workouts-published'::text,
      'info'::text,
      'workout_schedule'::text,
      'No workouts are published yet'::text,
      'Publish the first workout so members can start logging results.'::text,
      '/admin/workouts'::text,
      'workout'::text,
      null::uuid,
      timezone('utc', now())
    from dashboard
    where dashboard.total_workout_count = 0

    union all

    select
      'no-workouts-this-week'::text,
      'warning'::text,
      'workout_schedule'::text,
      'This week has no published workouts'::text,
      'Members will not see anything in the weekly feed until a workout is published for this week.'::text,
      '/admin/workouts'::text,
      'workout'::text,
      null::uuid,
      timezone('utc', now())
    from dashboard
    where dashboard.total_workout_count > 0
      and dashboard.published_this_week_count = 0
  ) items
  order by created_at desc, item_key asc;
end;
$$;

create or replace function public.get_member_attention_feed(
  p_group_id uuid default null
)
returns table (
  item_key text,
  severity text,
  kind text,
  title text,
  message text,
  href text,
  entity_type text,
  entity_id uuid,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile_id uuid := auth.uid();
  v_group_id uuid;
begin
  if v_profile_id is null then
    raise exception 'You must be signed in to view member attention feed.';
  end if;

  v_group_id := coalesce(p_group_id, public.get_primary_group_id_for_profile(v_profile_id));

  if v_group_id is not null
    and not (
      public.current_user_is_group_member(v_group_id)
      or public.current_user_is_group_admin(v_group_id)
    ) then
    raise exception 'You can only view attention items for your active group.';
  end if;

  return query
  with profile_stats as (
    select *
    from public.get_current_profile_stats(v_group_id)
  ),
  group_stats as (
    select *
    from public.get_admin_dashboard_stats(v_group_id)
  ),
  latest_published_workout as (
    select
      w.id,
      w.title,
      w.published_at,
      w.workout_date
    from public.workouts w
    where w.group_id = v_group_id
      and w.status = 'published'
    order by coalesce(w.published_at, w.updated_at, w.created_at) desc, w.workout_date desc
    limit 1
  )
  select *
  from (
    select
      'complete-profile'::text as item_key,
      'warning'::text as severity,
      'profile_setup'::text as kind,
      'Complete your profile'::text as title,
      'Add a display name so your results and leaderboard entries are recognizable.'::text as message,
      '/complete-profile'::text as href,
      'profile'::text as entity_type,
      profile_stats.profile_id as entity_id,
      timezone('utc', now()) as created_at
    from profile_stats
    where nullif(trim(coalesce(profile_stats.display_name, '')), '') is null

    union all

    select
      'add-avatar'::text,
      'info'::text,
      'profile_setup'::text,
      'Add your avatar'::text,
      'Upload a profile photo so coaches and teammates can spot you quickly.'::text,
      '/avatar-upload'::text,
      'profile'::text,
      profile_stats.profile_id,
      timezone('utc', now())
    from profile_stats
    where nullif(trim(coalesce(profile_stats.avatar_url, '')), '') is null

    union all

    select
      'workouts-live'::text,
      'success'::text,
      'workout_publish'::text,
      coalesce(latest_published_workout.title, 'New workout published')::text,
      case
        when group_stats.published_this_week_count = 1 then
          'There is 1 published workout ready for you this week.'
        else
          format(
            'There are %s published workouts ready for you this week.',
            group_stats.published_this_week_count
          )::text
      end as message,
      coalesce('/workout/' || latest_published_workout.id::text, '/(tabs)/this-week')::text,
      'workout'::text,
      latest_published_workout.id,
      coalesce(latest_published_workout.published_at, timezone('utc', now()))
    from group_stats
    left join latest_published_workout
      on true
    where group_stats.published_this_week_count > 0

    union all

    select
      'log-first-result'::text,
      'warning'::text,
      'result_prompt'::text,
      'Log your first result'::text,
      'Your workout feed is live. Add your first score to start tracking progress.'::text,
      coalesce('/workout/' || latest_published_workout.id::text || '/submit', '/(tabs)/this-week')::text,
      'workout'::text,
      latest_published_workout.id,
      coalesce(latest_published_workout.published_at, timezone('utc', now()))
    from profile_stats
    join group_stats
      on true
    left join latest_published_workout
      on true
    where group_stats.published_this_week_count > 0
      and profile_stats.total_result_count = 0

    union all

    select
      'log-this-week'::text,
      'warning'::text,
      'result_prompt'::text,
      'You have not logged a result this week'::text,
      'Open the current workout and submit a score to stay on the leaderboard.'::text,
      coalesce('/workout/' || latest_published_workout.id::text || '/submit', '/(tabs)/this-week')::text,
      'workout'::text,
      latest_published_workout.id,
      coalesce(latest_published_workout.published_at, timezone('utc', now()))
    from profile_stats
    join group_stats
      on true
    left join latest_published_workout
      on true
    where group_stats.published_this_week_count > 0
      and profile_stats.total_result_count > 0
      and profile_stats.results_this_week_count = 0

    union all

    select
      'weekly-progress'::text,
      'success'::text,
      'progress'::text,
      'Your weekly progress is moving'::text,
      format(
        'You have logged %s result%s this week.',
        profile_stats.results_this_week_count,
        case when profile_stats.results_this_week_count = 1 then '' else 's' end
      )::text,
      '/result'::text,
      'result_entry'::text,
      null::uuid,
      coalesce(profile_stats.last_result_at, timezone('utc', now()))
    from profile_stats
    where profile_stats.results_this_week_count > 0

    union all

    select
      'no-workouts-this-week'::text,
      'info'::text,
      'workout_publish'::text,
      'This week''s feed is still empty'::text,
      'Your group has not published a workout for this week yet.'::text,
      '/(tabs)/this-week'::text,
      'workout'::text,
      null::uuid,
      timezone('utc', now())
    from group_stats
    where group_stats.published_this_week_count = 0
  ) items
  order by created_at desc, item_key asc;
end;
$$;

grant execute on function public.get_admin_attention_feed(uuid) to authenticated;
grant execute on function public.get_member_attention_feed(uuid) to authenticated;
