create or replace function public.should_track_draft_exercise_line(
  p_source_text text,
  p_segment_type text default null
)
returns boolean
language sql
immutable
set search_path = ''
as $$
  with normalized as (
    select public.normalize_workout_text(p_source_text) as value
  )
  select
    case
      when value = '' then false
      when lower(coalesce(p_segment_type, '')) in ('rest', 'format', 'workout') then false
      when value ~ '^[0-9]+\s+rounds?$' then false
      when value like 'score %' then false
      when value like 'rest %' then false
      when value like 'continue where you left off%' then false
      when value like 'rx %' then false
      when value like 'tc %' then false
      when value like 'time cap %' then false
      when value like 'barbell %' then false
      when value like 'dumbbell %' then false
      when value like 'build to a heavy%' then false
      else true
    end
  from normalized;
$$;

do $$
declare
  v_draft_id uuid;
begin
  for v_draft_id in
    select wd.id
    from public.workout_drafts wd
  loop
    perform public.refresh_draft_exercise_mappings_internal(v_draft_id);
  end loop;
end;
$$;
