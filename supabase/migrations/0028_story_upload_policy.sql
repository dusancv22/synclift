alter table public.groups
  add column if not exists story_upload_policy text not null default 'members_can_upload'
  check (story_upload_policy in ('admins_only', 'members_can_upload'));

create or replace function public.current_user_can_upload_story_screenshots(
  target_group_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when g.story_upload_policy = 'admins_only' then public.current_user_is_group_admin(g.id)
    else (
      public.current_user_is_group_member(g.id)
      or public.current_user_is_group_admin(g.id)
    )
  end
  from public.groups g
  where g.id = target_group_id
$$;

grant execute on function public.current_user_can_upload_story_screenshots(uuid) to authenticated;

create or replace function public.set_group_story_upload_policy(
  p_group_id uuid,
  p_policy text
)
returns text
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.current_user_is_group_admin(p_group_id) then
    raise exception 'Only admins can update story upload policy.';
  end if;

  if p_policy not in ('admins_only', 'members_can_upload') then
    raise exception 'Invalid story upload policy.';
  end if;

  update public.groups
  set
    story_upload_policy = p_policy,
    updated_at = timezone('utc', now())
  where id = p_group_id;

  return p_policy;
end;
$$;

grant execute on function public.set_group_story_upload_policy(uuid, text) to authenticated;

create or replace function public.create_story_upload_batch(
  p_group_id uuid,
  p_target_week_start date,
  p_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile_id uuid := auth.uid();
  v_batch_id uuid;
begin
  if v_profile_id is null then
    raise exception 'Authentication required.';
  end if;

  if not public.current_user_can_upload_story_screenshots(p_group_id) then
    raise exception 'You do not have permission to upload story screenshots for this group.';
  end if;

  insert into public.story_upload_batches (
    group_id,
    target_week_start,
    source_type,
    status,
    notes,
    uploaded_by,
    created_by,
    updated_by
  )
  values (
    p_group_id,
    p_target_week_start,
    'instagram_story_screenshots',
    'draft',
    nullif(trim(p_notes), ''),
    v_profile_id,
    v_profile_id,
    v_profile_id
  )
  returning id into v_batch_id;

  return v_batch_id;
end;
$$;

grant execute on function public.create_story_upload_batch(uuid, date, text) to authenticated;
