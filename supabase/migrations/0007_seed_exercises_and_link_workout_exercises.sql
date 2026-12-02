insert into public.exercises (
  canonical_name,
  aliases,
  description,
  tutorial_url,
  status
)
values
  (
    'Running',
    array['Run', 'Team Run', '400m Run', '800m Team Run'],
    'Maintain a consistent pace with an upright torso, controlled breathing, and efficient foot strike.',
    'https://www.youtube.com/watch?v=jWYSvlhjm40',
    'published'
  ),
  (
    'Abmat Sit Ups',
    array['Sit Ups', 'Synchro Abmat Sit Ups'],
    'Use the Abmat to move through a full range of motion and finish every rep with an active sit-up.',
    'https://www.youtube.com/watch?v=VIZX2Ru9qU8',
    'published'
  ),
  (
    'Thrusters',
    array['Barbell Thrusters', 'DB Thrusters'],
    'Move smoothly from a full squat into an overhead press, finishing with hips, knees, and elbows locked out.',
    'https://www.youtube.com/watch?v=L219ltL15zk',
    'published'
  ),
  (
    'Bench Press',
    array['Close-Grip Bench Press', 'Barbell Bench Press'],
    'Lower the bar under control to the chest and press to full elbow extension with a stable upper back.',
    null,
    'published'
  ),
  (
    'Bar Muscle Ups',
    array['Muscle Ups', 'Bar MU'],
    'Use a strong kip, aggressive turnover, and stable support position above the bar.',
    null,
    'published'
  ),
  (
    'Ring Muscle Ups',
    array['Ring MU'],
    'Generate momentum through the kip, transition quickly, and finish with the rings turned out in support.',
    null,
    'published'
  ),
  (
    'Single Under Crossovers',
    array['Single under Cross overs', 'Crossovers'],
    'Keep the rope path compact and maintain rhythm through each crossover.',
    null,
    'published'
  ),
  (
    'Kettlebell Swings',
    array['KB Swings', 'Kettlebell Swing'],
    'Drive the kettlebell with a powerful hip extension while keeping the back neutral.',
    null,
    'published'
  ),
  (
    'Sumo Deadlift',
    array['Sumo Deadlifts'],
    'Set a wide stance, keep the chest tall, and push through the floor while keeping the bar close.',
    null,
    'published'
  ),
  (
    'Conventional Deadlift',
    array['Deadlift', 'Conventional Deadlifts'],
    'Brace before the pull, keep the lats tight, and extend hips and knees together to stand tall.',
    null,
    'published'
  ),
  (
    'Rowing',
    array['Row', '500/400m Row', 'Cal Row'],
    'Drive with the legs first, then swing the torso and finish with the arms for a smooth stroke.',
    null,
    'published'
  ),
  (
    'Power Clean & Jerk',
    array['Clean & Jerk', 'Power Clean and Jerk'],
    'Receive the clean in an active front rack, then drive vertically and lock out the jerk overhead.',
    null,
    'published'
  ),
  (
    'Hang Power Clean & Jerk',
    array['Hang Power Clean & Jerks', 'Hang Power Clean and Jerk'],
    'Stay over the bar from the hang, extend explosively, and receive the clean high before finishing the jerk.',
    null,
    'published'
  ),
  (
    'Front Squat',
    array['Front Squats'],
    'Keep elbows high, stay balanced over mid-foot, and drive out of the bottom with an upright torso.',
    null,
    'published'
  ),
  (
    'Back Squat',
    array['Back Squats'],
    'Brace the trunk, track the knees over the toes, and stand up with a strong hip drive.',
    null,
    'published'
  ),
  (
    'Chest to Bar Pull Ups',
    array['Chest to bar Pull Ups', 'Chest-to-Bar Pull Ups', 'C2B Pull Ups'],
    'Use an efficient kip and pull until the chest clearly contacts the bar.',
    null,
    'published'
  ),
  (
    'Dumbbell Box Step Overs',
    array['DB Box Step Overs', 'Dumbbell Box Step Overs 60/50cm'],
    'Stay balanced on the box, stand to full extension, and control the step down each rep.',
    null,
    'published'
  ),
  (
    'Devil Press',
    array['Devil Presses'],
    'Move smoothly from the burpee into the dumbbell swing-to-lockout without pausing.',
    null,
    'published'
  ),
  (
    'Echo Bike',
    array['Bike', 'Cal Echo Bike'],
    'Push and pull aggressively while keeping cadence sustainable through the interval.',
    null,
    'published'
  )
on conflict (canonical_name) do update
set
  aliases = excluded.aliases,
  description = excluded.description,
  tutorial_url = excluded.tutorial_url,
  status = excluded.status,
  updated_at = timezone('utc', now());

create or replace function public.normalize_workout_text(input_text text)
returns text
language sql
immutable
set search_path = ''
as $$
  select trim(
    regexp_replace(
      lower(coalesce(input_text, '')),
      '[^a-z0-9]+',
      ' ',
      'g'
    )
  );
$$;

create or replace function public.refresh_workout_exercises_from_text(
  p_workout_id uuid,
  p_source_text text
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_group_id uuid;
  v_normalized_text text;
  v_inserted_count integer;
begin
  select w.group_id
  into v_group_id
  from public.workouts w
  where w.id = p_workout_id;

  if not found then
    raise exception 'Workout not found.';
  end if;

  if not public.current_user_is_group_admin(v_group_id) then
    raise exception 'Only group admins can refresh workout exercises.';
  end if;

  v_normalized_text := public.normalize_workout_text(p_source_text);

  delete from public.workout_exercises
  where workout_id = p_workout_id;

  with candidate_matches as (
    select
      e.id as exercise_id,
      position(
        ' ' || public.normalize_workout_text(candidate) || ' '
        in ' ' || v_normalized_text || ' '
      ) as match_pos,
      length(public.normalize_workout_text(candidate)) as candidate_length
    from public.exercises e
    cross join lateral unnest(array[e.canonical_name]::text[] || e.aliases) as candidate
    where e.status = 'published'
      and public.normalize_workout_text(candidate) <> ''
      and position(
        ' ' || public.normalize_workout_text(candidate) || ' '
        in ' ' || v_normalized_text || ' '
      ) > 0
  ),
  matched_exercises as (
    select
      exercise_id,
      min(match_pos) as first_match_pos,
      max(candidate_length) as best_match_length
    from candidate_matches
    group by exercise_id
  ),
  inserted as (
    insert into public.workout_exercises (
      workout_id,
      exercise_id,
      sort_order
    )
    select
      p_workout_id,
      exercise_id,
      row_number() over (
        order by first_match_pos asc, best_match_length desc, exercise_id asc
      ) - 1
    from matched_exercises
    order by first_match_pos asc, best_match_length desc, exercise_id asc
    returning 1
  )
  select count(*)::integer
  into v_inserted_count
  from inserted;

  return coalesce(v_inserted_count, 0);
end;
$$;

grant execute on function public.normalize_workout_text(text) to authenticated;
grant execute on function public.refresh_workout_exercises_from_text(uuid, text) to authenticated;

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
