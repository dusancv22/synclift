create or replace function public.list_group_members(
  p_group_id uuid
)
returns table (
  profile_id uuid,
  display_name text,
  email text,
  avatar_url text,
  role public.group_role,
  status public.member_status,
  joined_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.current_user_is_group_admin(p_group_id) then
    raise exception 'Only group admins can list members.';
  end if;

  return query
  select
    p.id,
    p.display_name,
    p.email,
    p.avatar_url,
    gm.role,
    gm.status,
    gm.joined_at
  from public.group_members gm
  join public.profiles p
    on p.id = gm.profile_id
  where gm.group_id = p_group_id
  order by
    case when gm.role = 'admin' then 0 else 1 end,
    lower(coalesce(p.display_name, p.email, '')),
    gm.joined_at;
end;
$$;

create or replace function public.update_group_member_role(
  p_group_id uuid,
  p_profile_id uuid,
  p_role public.group_role
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member public.group_members%rowtype;
  v_active_admin_count integer;
begin
  if not public.current_user_is_group_admin(p_group_id) then
    raise exception 'Only group admins can update member roles.';
  end if;

  select *
  into v_member
  from public.group_members gm
  where gm.group_id = p_group_id
    and gm.profile_id = p_profile_id;

  if not found then
    raise exception 'Group member not found.';
  end if;

  if v_member.role = 'admin'
    and v_member.status = 'active'
    and p_role <> 'admin' then
    select count(*)::integer
    into v_active_admin_count
    from public.group_members gm
    where gm.group_id = p_group_id
      and gm.role = 'admin'
      and gm.status = 'active';

    if v_active_admin_count <= 1 then
      raise exception 'Group must keep at least one active admin.';
    end if;
  end if;

  update public.group_members
  set
    role = p_role,
    updated_at = timezone('utc', now())
  where group_id = p_group_id
    and profile_id = p_profile_id;

  return p_profile_id;
end;
$$;

create or replace function public.update_group_member_status(
  p_group_id uuid,
  p_profile_id uuid,
  p_status public.member_status
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member public.group_members%rowtype;
  v_active_admin_count integer;
begin
  if not public.current_user_is_group_admin(p_group_id) then
    raise exception 'Only group admins can update member status.';
  end if;

  select *
  into v_member
  from public.group_members gm
  where gm.group_id = p_group_id
    and gm.profile_id = p_profile_id;

  if not found then
    raise exception 'Group member not found.';
  end if;

  if v_member.role = 'admin'
    and v_member.status = 'active'
    and p_status <> 'active' then
    select count(*)::integer
    into v_active_admin_count
    from public.group_members gm
    where gm.group_id = p_group_id
      and gm.role = 'admin'
      and gm.status = 'active';

    if v_active_admin_count <= 1 then
      raise exception 'Group must keep at least one active admin.';
    end if;
  end if;

  update public.group_members
  set
    status = p_status,
    updated_at = timezone('utc', now())
  where group_id = p_group_id
    and profile_id = p_profile_id;

  return p_profile_id;
end;
$$;

grant execute on function public.list_group_members(uuid) to authenticated;
grant execute on function public.update_group_member_role(uuid, uuid, public.group_role) to authenticated;
grant execute on function public.update_group_member_status(uuid, uuid, public.member_status) to authenticated;
