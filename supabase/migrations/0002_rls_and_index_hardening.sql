create index if not exists exercises_created_by_idx
  on public.exercises (created_by);

create index if not exists exercises_updated_by_idx
  on public.exercises (updated_by);

create index if not exists workouts_created_by_idx
  on public.workouts (created_by);

create index if not exists workouts_updated_by_idx
  on public.workouts (updated_by);

create index if not exists workout_exercises_exercise_idx
  on public.workout_exercises (exercise_id);

create index if not exists exercise_logs_result_entry_idx
  on public.exercise_logs (result_entry_id);

create index if not exists exercise_logs_exercise_idx
  on public.exercise_logs (exercise_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop policy if exists "profiles_select_visible_group_members" on public.profiles;
drop policy if exists "profiles_insert_self" on public.profiles;
drop policy if exists "profiles_update_self" on public.profiles;

create policy "profiles_select_visible_group_members"
  on public.profiles
  for select
  to authenticated
  using (
    (select auth.uid()) = id
    or public.current_user_shares_group_with_profile(id)
  );

create policy "profiles_insert_self"
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "profiles_update_self"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "group_members_select_own_or_admin" on public.group_members;
drop policy if exists "group_members_manage_admin" on public.group_members;

create policy "group_members_select_own_or_admin"
  on public.group_members
  for select
  to authenticated
  using (
    profile_id = (select auth.uid())
    or (
      status = 'active'
      and public.current_user_is_group_member(group_id)
    )
    or public.current_user_is_group_admin(group_id)
  );

create policy "group_members_insert_admin"
  on public.group_members
  for insert
  to authenticated
  with check (public.current_user_is_group_admin(group_id));

create policy "group_members_update_admin"
  on public.group_members
  for update
  to authenticated
  using (public.current_user_is_group_admin(group_id))
  with check (public.current_user_is_group_admin(group_id));

create policy "group_members_delete_admin"
  on public.group_members
  for delete
  to authenticated
  using (public.current_user_is_group_admin(group_id));

drop policy if exists "exercises_select_published_or_admin" on public.exercises;
drop policy if exists "exercises_manage_admin" on public.exercises;

create policy "exercises_select_published_or_admin"
  on public.exercises
  for select
  to authenticated
  using (
    status = 'published'
    or public.current_user_is_any_admin()
  );

create policy "exercises_insert_admin"
  on public.exercises
  for insert
  to authenticated
  with check (public.current_user_is_any_admin());

create policy "exercises_update_admin"
  on public.exercises
  for update
  to authenticated
  using (public.current_user_is_any_admin())
  with check (public.current_user_is_any_admin());

create policy "exercises_delete_admin"
  on public.exercises
  for delete
  to authenticated
  using (public.current_user_is_any_admin());

drop policy if exists "workouts_select_member_visible" on public.workouts;
drop policy if exists "workouts_manage_group_admin" on public.workouts;

create policy "workouts_select_member_visible"
  on public.workouts
  for select
  to authenticated
  using (public.current_user_can_read_workout(id));

create policy "workouts_insert_group_admin"
  on public.workouts
  for insert
  to authenticated
  with check (public.current_user_is_group_admin(group_id));

create policy "workouts_update_group_admin"
  on public.workouts
  for update
  to authenticated
  using (public.current_user_is_group_admin(group_id))
  with check (public.current_user_is_group_admin(group_id));

create policy "workouts_delete_group_admin"
  on public.workouts
  for delete
  to authenticated
  using (public.current_user_is_group_admin(group_id));

drop policy if exists "workout_exercises_select_visible_workout" on public.workout_exercises;
drop policy if exists "workout_exercises_manage_group_admin" on public.workout_exercises;

create policy "workout_exercises_select_visible_workout"
  on public.workout_exercises
  for select
  to authenticated
  using (public.current_user_can_read_workout(workout_id));

create policy "workout_exercises_insert_group_admin"
  on public.workout_exercises
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.workouts w
      where w.id = workout_id
        and public.current_user_is_group_admin(w.group_id)
    )
  );

create policy "workout_exercises_update_group_admin"
  on public.workout_exercises
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.workouts w
      where w.id = workout_id
        and public.current_user_is_group_admin(w.group_id)
    )
  )
  with check (
    exists (
      select 1
      from public.workouts w
      where w.id = workout_id
        and public.current_user_is_group_admin(w.group_id)
    )
  );

create policy "workout_exercises_delete_group_admin"
  on public.workout_exercises
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.workouts w
      where w.id = workout_id
        and public.current_user_is_group_admin(w.group_id)
    )
  );

drop policy if exists "result_entries_select_group_member" on public.result_entries;
drop policy if exists "result_entries_insert_self" on public.result_entries;
drop policy if exists "result_entries_update_self" on public.result_entries;
drop policy if exists "result_entries_delete_self" on public.result_entries;

create policy "result_entries_select_group_member"
  on public.result_entries
  for select
  to authenticated
  using (public.current_user_can_read_workout(workout_id));

create policy "result_entries_insert_self"
  on public.result_entries
  for insert
  to authenticated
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

create policy "result_entries_update_self"
  on public.result_entries
  for update
  to authenticated
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()));

create policy "result_entries_delete_self"
  on public.result_entries
  for delete
  to authenticated
  using (profile_id = (select auth.uid()));

drop policy if exists "exercise_logs_select_owner_or_visible_workout" on public.exercise_logs;
drop policy if exists "exercise_logs_manage_owner" on public.exercise_logs;

create policy "exercise_logs_select_owner_or_visible_workout"
  on public.exercise_logs
  for select
  to authenticated
  using (
    public.current_user_owns_result_entry(result_entry_id)
    or exists (
      select 1
      from public.result_entries re
      where re.id = result_entry_id
        and public.current_user_can_read_workout(re.workout_id)
    )
  );

create policy "exercise_logs_insert_owner"
  on public.exercise_logs
  for insert
  to authenticated
  with check (public.current_user_owns_result_entry(result_entry_id));

create policy "exercise_logs_update_owner"
  on public.exercise_logs
  for update
  to authenticated
  using (public.current_user_owns_result_entry(result_entry_id))
  with check (public.current_user_owns_result_entry(result_entry_id));

create policy "exercise_logs_delete_owner"
  on public.exercise_logs
  for delete
  to authenticated
  using (public.current_user_owns_result_entry(result_entry_id));
