create or replace function public.review_workout_draft(
  p_draft_id uuid,
  p_review_status text,
  p_review_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_draft public.workout_drafts%rowtype;
  v_now timestamptz := timezone('utc', now());
  v_review_status text;
begin
  v_review_status := lower(trim(coalesce(p_review_status, '')));

  if v_review_status not in ('approved', 'rejected') then
    raise exception 'Review status must be approved or rejected.';
  end if;

  select *
  into v_draft
  from public.workout_drafts wd
  where wd.id = p_draft_id;

  if not found then
    raise exception 'Workout draft not found.';
  end if;

  if not public.current_user_is_group_admin(v_draft.group_id) then
    raise exception 'Only group admins can review workout drafts.';
  end if;

  update public.workout_drafts
  set
    review_status = v_review_status,
    review_notes = nullif(trim(coalesce(p_review_notes, '')), ''),
    updated_by = auth.uid(),
    updated_at = v_now
  where id = v_draft.id;

  update public.ocr_import_runs ir
  set
    status = 'processed',
    completed_at = coalesce(ir.completed_at, v_now),
    updated_by = auth.uid(),
    updated_at = v_now
  where ir.id = v_draft.import_run_id
    and not exists (
      select 1
      from public.workout_drafts wd
      where wd.import_run_id = ir.id
        and wd.review_status = 'pending_review'
    );

  return v_draft.id;
end;
$$;

grant execute on function public.review_workout_draft(uuid, text, text) to authenticated;
