drop function if exists public.list_ocr_import_runs(uuid);
drop function if exists public.get_ocr_import_run_detail(uuid);

create or replace function public.list_ocr_import_runs(
  p_group_id uuid
)
returns table (
  import_run_id uuid,
  import_mode text,
  source_ref text,
  parser_version text,
  status text,
  started_at timestamptz,
  completed_at timestamptz,
  created_by uuid,
  updated_by uuid,
  created_at timestamptz,
  updated_at timestamptz,
  draft_count bigint,
  pending_count bigint,
  approved_count bigint,
  rejected_count bigint,
  published_count bigint,
  mapping_count bigint,
  resolved_mapping_count bigint,
  unresolved_mapping_count bigint,
  ignored_mapping_count bigint,
  unresolved_draft_count bigint
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.current_user_is_group_admin(p_group_id) then
    raise exception 'Only group admins can view import runs.';
  end if;

  return query
  with run_scope as (
    select ir.*
    from public.ocr_import_runs ir
    where ir.group_id = p_group_id
  ),
  draft_counts as (
    select
      wd.import_run_id,
      count(wd.id)::bigint as draft_count,
      count(*) filter (where wd.review_status = 'pending_review')::bigint as pending_count,
      count(*) filter (where wd.review_status = 'approved')::bigint as approved_count,
      count(*) filter (where wd.review_status = 'rejected')::bigint as rejected_count,
      count(*) filter (where wd.published_workout_id is not null)::bigint as published_count
    from public.workout_drafts wd
    join run_scope ir
      on ir.id = wd.import_run_id
    group by wd.import_run_id
  ),
  mapping_counts as (
    select
      mapping.import_run_id,
      count(mapping.id)::bigint as mapping_count,
      count(*) filter (where mapping.mapping_status = 'resolved')::bigint as resolved_mapping_count,
      count(*) filter (where mapping.mapping_status = 'unresolved')::bigint as unresolved_mapping_count,
      count(*) filter (where mapping.mapping_status = 'ignored')::bigint as ignored_mapping_count,
      count(distinct mapping.draft_id) filter (where mapping.mapping_status = 'unresolved')::bigint as unresolved_draft_count
    from public.workout_draft_exercise_mappings mapping
    join run_scope ir
      on ir.id = mapping.import_run_id
    group by mapping.import_run_id
  )
  select
    ir.id,
    ir.import_mode,
    ir.source_ref,
    ir.parser_version,
    ir.status,
    ir.started_at,
    ir.completed_at,
    ir.created_by,
    ir.updated_by,
    ir.created_at,
    ir.updated_at,
    coalesce(dc.draft_count, 0),
    coalesce(dc.pending_count, 0),
    coalesce(dc.approved_count, 0),
    coalesce(dc.rejected_count, 0),
    coalesce(dc.published_count, 0),
    coalesce(mc.mapping_count, 0),
    coalesce(mc.resolved_mapping_count, 0),
    coalesce(mc.unresolved_mapping_count, 0),
    coalesce(mc.ignored_mapping_count, 0),
    coalesce(mc.unresolved_draft_count, 0)
  from run_scope ir
  left join draft_counts dc
    on dc.import_run_id = ir.id
  left join mapping_counts mc
    on mc.import_run_id = ir.id
  order by ir.started_at desc, ir.created_at desc;
end;
$$;

create or replace function public.get_ocr_import_run_detail(
  p_import_run_id uuid
)
returns table (
  import_run_id uuid,
  group_id uuid,
  import_mode text,
  source_ref text,
  parser_version text,
  status text,
  source_payload jsonb,
  started_at timestamptz,
  completed_at timestamptz,
  created_by uuid,
  updated_by uuid,
  created_at timestamptz,
  updated_at timestamptz,
  draft_count bigint,
  pending_count bigint,
  approved_count bigint,
  rejected_count bigint,
  published_count bigint,
  mapping_count bigint,
  resolved_mapping_count bigint,
  unresolved_mapping_count bigint,
  ignored_mapping_count bigint,
  unresolved_draft_count bigint
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_group_id uuid;
begin
  select ir.group_id
  into v_group_id
  from public.ocr_import_runs ir
  where ir.id = p_import_run_id;

  if not found then
    raise exception 'Import run not found.';
  end if;

  if not public.current_user_is_group_admin(v_group_id) then
    raise exception 'Only group admins can view import run detail.';
  end if;

  return query
  with run_scope as (
    select ir.*
    from public.ocr_import_runs ir
    where ir.id = p_import_run_id
  ),
  draft_counts as (
    select
      wd.import_run_id,
      count(wd.id)::bigint as draft_count,
      count(*) filter (where wd.review_status = 'pending_review')::bigint as pending_count,
      count(*) filter (where wd.review_status = 'approved')::bigint as approved_count,
      count(*) filter (where wd.review_status = 'rejected')::bigint as rejected_count,
      count(*) filter (where wd.published_workout_id is not null)::bigint as published_count
    from public.workout_drafts wd
    join run_scope ir
      on ir.id = wd.import_run_id
    group by wd.import_run_id
  ),
  mapping_counts as (
    select
      mapping.import_run_id,
      count(mapping.id)::bigint as mapping_count,
      count(*) filter (where mapping.mapping_status = 'resolved')::bigint as resolved_mapping_count,
      count(*) filter (where mapping.mapping_status = 'unresolved')::bigint as unresolved_mapping_count,
      count(*) filter (where mapping.mapping_status = 'ignored')::bigint as ignored_mapping_count,
      count(distinct mapping.draft_id) filter (where mapping.mapping_status = 'unresolved')::bigint as unresolved_draft_count
    from public.workout_draft_exercise_mappings mapping
    join run_scope ir
      on ir.id = mapping.import_run_id
    group by mapping.import_run_id
  )
  select
    ir.id,
    ir.group_id,
    ir.import_mode,
    ir.source_ref,
    ir.parser_version,
    ir.status,
    ir.source_payload,
    ir.started_at,
    ir.completed_at,
    ir.created_by,
    ir.updated_by,
    ir.created_at,
    ir.updated_at,
    coalesce(dc.draft_count, 0),
    coalesce(dc.pending_count, 0),
    coalesce(dc.approved_count, 0),
    coalesce(dc.rejected_count, 0),
    coalesce(dc.published_count, 0),
    coalesce(mc.mapping_count, 0),
    coalesce(mc.resolved_mapping_count, 0),
    coalesce(mc.unresolved_mapping_count, 0),
    coalesce(mc.ignored_mapping_count, 0),
    coalesce(mc.unresolved_draft_count, 0)
  from run_scope ir
  left join draft_counts dc
    on dc.import_run_id = ir.id
  left join mapping_counts mc
    on mc.import_run_id = ir.id;
end;
$$;

grant execute on function public.list_ocr_import_runs(uuid) to authenticated;
grant execute on function public.get_ocr_import_run_detail(uuid) to authenticated;
