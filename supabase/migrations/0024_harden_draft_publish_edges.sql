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

  if v_draft.published_workout_id is not null then
    raise exception 'Published workout drafts can no longer be reviewed.';
  end if;

  if v_draft.review_status = v_review_status
     and coalesce(v_draft.review_notes, '') = nullif(trim(coalesce(p_review_notes, '')), '')
  then
    return v_draft.id;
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

  if trim(coalesce(v_draft.title, '')) = '' then
    raise exception 'Workout draft must have a title before publishing.';
  end if;

  if v_draft.review_status = 'rejected' then
    raise exception 'Rejected workout drafts cannot be published.';
  end if;

  if v_draft.review_status <> 'approved' then
    raise exception 'Only approved workout drafts can be published.';
  end if;

  if exists (
    select 1
    from public.workout_draft_exercise_mappings m
    where m.draft_id = v_draft.id
      and m.mapping_status = 'unresolved'
  ) then
    raise exception 'Resolve or ignore all draft exercise mappings before publishing.';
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

create or replace function public.replace_workout_exercises(
  p_workout_id uuid,
  p_links jsonb default '[]'::jsonb
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_group_id uuid;
  v_normalized_links jsonb;
  v_inserted_count integer := 0;
begin
  select w.group_id
  into v_group_id
  from public.workouts w
  where w.id = p_workout_id;

  if not found then
    raise exception 'Workout not found.';
  end if;

  if not public.current_user_is_group_admin(v_group_id) then
    raise exception 'Only group admins can manage workout exercises.';
  end if;

  v_normalized_links := coalesce(p_links, '[]'::jsonb);

  if jsonb_typeof(v_normalized_links) <> 'array' then
    raise exception 'Workout exercise links must be a JSON array.';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(v_normalized_links) as item(value)
    where jsonb_typeof(item.value) <> 'object'
       or trim(coalesce(item.value ->> 'exercise_id', '')) = ''
  ) then
    raise exception 'Each workout exercise link must include exercise_id.';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(v_normalized_links) as item(value)
    where trim(item.value ->> 'exercise_id') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
  ) then
    raise exception 'Workout exercise links contain an invalid exercise id.';
  end if;

  if exists (
    select 1
    from (
      select trim(item.value ->> 'exercise_id') as exercise_id_text
      from jsonb_array_elements(v_normalized_links) as item(value)
    ) requested
    left join public.exercises e
      on e.id = requested.exercise_id_text::uuid
    where e.id is null
  ) then
    raise exception 'Workout exercise links contain an unknown exercise.';
  end if;

  delete from public.workout_exercises
  where workout_id = p_workout_id;

  with ordered_links as (
    select
      trim(item.value ->> 'exercise_id')::uuid as exercise_id,
      nullif(trim(coalesce(item.value ->> 'notes', '')), '') as notes,
      ordinality - 1 as sort_order
    from jsonb_array_elements(v_normalized_links) with ordinality as item(value, ordinality)
  ),
  deduped_links as (
    select distinct on (exercise_id)
      exercise_id,
      notes,
      sort_order
    from ordered_links
    order by exercise_id, sort_order asc
  ),
  inserted as (
    insert into public.workout_exercises (
      workout_id,
      exercise_id,
      notes,
      sort_order
    )
    select
      p_workout_id,
      deduped_links.exercise_id,
      deduped_links.notes,
      row_number() over (order by deduped_links.sort_order asc, deduped_links.exercise_id asc) - 1
    from deduped_links
    order by deduped_links.sort_order asc, deduped_links.exercise_id asc
    returning 1
  )
  select count(*)::integer
  into v_inserted_count
  from inserted;

  perform public.log_admin_activity_event(
    v_group_id,
    'workout_exercises_replaced',
    'workout',
    p_workout_id,
    jsonb_build_object(
      'linked_exercise_count', coalesce(v_inserted_count, 0),
      'links', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object(
              'exercise_id', we.exercise_id,
              'notes', we.notes,
              'sort_order', we.sort_order
            )
            order by we.sort_order asc, we.id asc
          ),
          '[]'::jsonb
        )
        from public.workout_exercises we
        where we.workout_id = p_workout_id
      )
    )
  );

  return coalesce(v_inserted_count, 0);
end;
$$;

grant execute on function public.replace_workout_exercises(uuid, jsonb) to authenticated;
