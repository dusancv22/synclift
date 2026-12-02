create or replace function public.publish_workout_draft(p_draft_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_draft public.workout_drafts%rowtype;
  v_workout_id uuid;
  v_now timestamptz := timezone('utc', now());
  v_description text;
begin
  select *
  into v_draft
  from public.workout_drafts wd
  where wd.id = p_draft_id;

  if not found then
    raise exception 'Workout draft not found.';
  end if;

  if not public.current_user_is_group_admin(v_draft.group_id) then
    raise exception 'Only group admins can publish workout drafts.';
  end if;

  if v_draft.workout_date is null then
    raise exception 'Workout draft must have a workout date before publishing.';
  end if;

  if v_draft.review_status = 'rejected' then
    raise exception 'Rejected workout drafts cannot be published.';
  end if;

  v_description := regexp_replace(
    coalesce(nullif(v_draft.raw_text, ''), v_draft.title),
    '\s*\|\s*',
    ' • ',
    'g'
  );

  if v_draft.published_workout_id is null then
    insert into public.workouts (
      group_id,
      workout_date,
      title,
      description,
      raw_text,
      source_type,
      status,
      published_at,
      created_by,
      updated_by
    )
    values (
      v_draft.group_id,
      v_draft.workout_date,
      v_draft.title,
      v_description,
      v_draft.raw_text,
      'ocr',
      'published',
      v_now,
      auth.uid(),
      auth.uid()
    )
    returning id into v_workout_id;
  else
    update public.workouts
    set
      workout_date = v_draft.workout_date,
      title = v_draft.title,
      description = v_description,
      raw_text = v_draft.raw_text,
      source_type = 'ocr',
      status = 'published',
      published_at = coalesce(published_at, v_now),
      updated_by = auth.uid(),
      updated_at = v_now
    where id = v_draft.published_workout_id
    returning id into v_workout_id;

    if v_workout_id is null then
      raise exception 'Linked published workout could not be updated.';
    end if;
  end if;

  update public.workout_drafts
  set
    review_status = 'approved',
    published_workout_id = v_workout_id,
    updated_by = auth.uid(),
    updated_at = v_now
  where id = v_draft.id;

  perform public.refresh_workout_exercises_from_text(
    v_workout_id,
    coalesce(v_draft.raw_text, v_draft.title)
  );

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

  return v_workout_id;
end;
$$;

grant execute on function public.publish_workout_draft(uuid) to authenticated;
