create unique index if not exists groups_single_default_idx
  on public.groups (is_default)
  where is_default;

create or replace function public.ensure_default_group_membership()
returns table (
  group_id uuid,
  role public.group_role,
  created_default_group boolean,
  promoted_to_admin boolean
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  default_group_id uuid;
  existing_role public.group_role;
  existing_status public.member_status;
  desired_role public.group_role;
  active_admin_count integer := 0;
  created_group boolean := false;
  promoted_admin boolean := false;
begin
  if current_user_id is null then
    raise exception 'Authentication required';
  end if;

  insert into public.profiles (id, email, display_name)
  select
    u.id,
    u.email,
    coalesce(u.raw_user_meta_data ->> 'display_name', split_part(coalesce(u.email, ''), '@', 1))
  from auth.users u
  where u.id = current_user_id
  on conflict (id) do update
    set email = excluded.email,
        display_name = coalesce(excluded.display_name, public.profiles.display_name),
        updated_at = timezone('utc', now());

  select g.id
  into default_group_id
  from public.groups g
  where g.is_default
  order by g.created_at
  limit 1;

  if default_group_id is null then
    insert into public.groups (slug, name, timezone, is_default)
    values ('synclift-crew', 'SyncLift Crew', 'Europe/Belgrade', true)
    returning id into default_group_id;

    created_group := true;
  end if;

  select gm.role, gm.status
  into existing_role, existing_status
  from public.group_members gm
  where gm.group_id = default_group_id
    and gm.profile_id = current_user_id
  limit 1;

  if existing_status = 'active' then
    return query
    select default_group_id, existing_role, created_group, false;
    return;
  end if;

  select count(*)::integer
  into active_admin_count
  from public.group_members gm
  where gm.group_id = default_group_id
    and gm.role = 'admin'
    and gm.status = 'active';

  desired_role := case
    when active_admin_count = 0 then 'admin'::public.group_role
    when existing_role is not null then existing_role
    else 'member'::public.group_role
  end;

  promoted_admin := desired_role = 'admin'
    and coalesce(existing_role, 'member'::public.group_role) <> 'admin'::public.group_role;

  insert into public.group_members (group_id, profile_id, role, status)
  values (default_group_id, current_user_id, desired_role, 'active')
  on conflict (group_id, profile_id) do update
    set role = excluded.role,
        status = excluded.status,
        updated_at = timezone('utc', now());

  return query
  select default_group_id, desired_role, created_group, promoted_admin;
end;
$$;

revoke all on function public.ensure_default_group_membership() from public;
grant execute on function public.ensure_default_group_membership() to authenticated;
