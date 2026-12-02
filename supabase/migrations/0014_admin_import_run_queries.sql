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
  published_count bigint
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
    count(wd.id)::bigint as draft_count,
    count(*) filter (where wd.review_status = 'pending_review')::bigint as pending_count,
    count(*) filter (where wd.review_status = 'approved')::bigint as approved_count,
    count(*) filter (where wd.review_status = 'rejected')::bigint as rejected_count,
    count(*) filter (where wd.published_workout_id is not null)::bigint as published_count
  from public.ocr_import_runs ir
  left join public.workout_drafts wd
    on wd.import_run_id = ir.id
  where ir.group_id = p_group_id
  group by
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
    ir.updated_at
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
  published_count bigint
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
    count(wd.id)::bigint as draft_count,
    count(*) filter (where wd.review_status = 'pending_review')::bigint as pending_count,
    count(*) filter (where wd.review_status = 'approved')::bigint as approved_count,
    count(*) filter (where wd.review_status = 'rejected')::bigint as rejected_count,
    count(*) filter (where wd.published_workout_id is not null)::bigint as published_count
  from public.ocr_import_runs ir
  left join public.workout_drafts wd
    on wd.import_run_id = ir.id
  where ir.id = p_import_run_id
  group by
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
    ir.updated_at;
end;
$$;

grant execute on function public.list_ocr_import_runs(uuid) to authenticated;
grant execute on function public.get_ocr_import_run_detail(uuid) to authenticated;
