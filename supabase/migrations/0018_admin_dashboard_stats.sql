create or replace function public.get_admin_dashboard_stats(
  p_group_id uuid
)
returns table (
  group_id uuid,
  timezone text,
  active_member_count bigint,
  active_admin_count bigint,
  total_workout_count bigint,
  published_workout_count bigint,
  draft_workout_count bigint,
  archived_workout_count bigint,
  published_this_week_count bigint,
  result_count bigint,
  import_run_count bigint,
  pending_import_run_count bigint,
  failed_import_run_count bigint,
  pending_draft_count bigint,
  approved_draft_count bigint,
  rejected_draft_count bigint,
  published_draft_count bigint,
  mapping_count bigint,
  unresolved_mapping_count bigint,
  unresolved_draft_count bigint
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_timezone text;
  v_week_start date;
  v_week_end date;
begin
  select g.timezone
  into v_timezone
  from public.groups g
  where g.id = p_group_id;

  if not found then
    raise exception 'Group not found.';
  end if;

  if not public.current_user_is_group_admin(p_group_id) then
    raise exception 'Only group admins can view dashboard stats.';
  end if;

  v_week_start := date_trunc('week', timezone(v_timezone, timezone('utc', now())))::date;
  v_week_end := (v_week_start + interval '6 day')::date;

  return query
  with member_counts as (
    select
      count(*) filter (where gm.status = 'active')::bigint as active_member_count,
      count(*) filter (where gm.status = 'active' and gm.role = 'admin')::bigint as active_admin_count
    from public.group_members gm
    where gm.group_id = p_group_id
  ),
  workout_counts as (
    select
      count(*)::bigint as total_workout_count,
      count(*) filter (where w.status = 'published')::bigint as published_workout_count,
      count(*) filter (where w.status = 'draft')::bigint as draft_workout_count,
      count(*) filter (where w.status = 'archived')::bigint as archived_workout_count,
      count(*) filter (
        where w.status = 'published'
          and w.workout_date between v_week_start and v_week_end
      )::bigint as published_this_week_count
    from public.workouts w
    where w.group_id = p_group_id
  ),
  result_counts as (
    select count(*)::bigint as result_count
    from public.result_entries re
    join public.workouts w
      on w.id = re.workout_id
    where w.group_id = p_group_id
  ),
  import_counts as (
    select
      count(*)::bigint as import_run_count,
      count(*) filter (where ir.status = 'pending_review')::bigint as pending_import_run_count,
      count(*) filter (where ir.status = 'failed')::bigint as failed_import_run_count
    from public.ocr_import_runs ir
    where ir.group_id = p_group_id
  ),
  draft_counts as (
    select
      count(*) filter (where wd.review_status = 'pending_review')::bigint as pending_draft_count,
      count(*) filter (where wd.review_status = 'approved')::bigint as approved_draft_count,
      count(*) filter (where wd.review_status = 'rejected')::bigint as rejected_draft_count,
      count(*) filter (where wd.published_workout_id is not null)::bigint as published_draft_count
    from public.workout_drafts wd
    where wd.group_id = p_group_id
  ),
  mapping_counts as (
    select
      count(*)::bigint as mapping_count,
      count(*) filter (where mapping.mapping_status = 'unresolved')::bigint as unresolved_mapping_count,
      count(distinct mapping.draft_id) filter (where mapping.mapping_status = 'unresolved')::bigint as unresolved_draft_count
    from public.workout_draft_exercise_mappings mapping
    where mapping.group_id = p_group_id
  )
  select
    p_group_id,
    v_timezone,
    coalesce(member_counts.active_member_count, 0),
    coalesce(member_counts.active_admin_count, 0),
    coalesce(workout_counts.total_workout_count, 0),
    coalesce(workout_counts.published_workout_count, 0),
    coalesce(workout_counts.draft_workout_count, 0),
    coalesce(workout_counts.archived_workout_count, 0),
    coalesce(workout_counts.published_this_week_count, 0),
    coalesce(result_counts.result_count, 0),
    coalesce(import_counts.import_run_count, 0),
    coalesce(import_counts.pending_import_run_count, 0),
    coalesce(import_counts.failed_import_run_count, 0),
    coalesce(draft_counts.pending_draft_count, 0),
    coalesce(draft_counts.approved_draft_count, 0),
    coalesce(draft_counts.rejected_draft_count, 0),
    coalesce(draft_counts.published_draft_count, 0),
    coalesce(mapping_counts.mapping_count, 0),
    coalesce(mapping_counts.unresolved_mapping_count, 0),
    coalesce(mapping_counts.unresolved_draft_count, 0)
  from member_counts, workout_counts, result_counts, import_counts, draft_counts, mapping_counts;
end;
$$;

grant execute on function public.get_admin_dashboard_stats(uuid) to authenticated;
