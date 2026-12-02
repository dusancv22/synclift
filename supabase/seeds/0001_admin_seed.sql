-- Replace the placeholder email locally before using this seed.
-- This assumes the auth user already exists and therefore has a profile row.

insert into public.groups (slug, name, timezone, is_default)
values ('synclift-crew', 'SyncLift Crew', 'Europe/Belgrade', true)
on conflict (slug) do update
  set name = excluded.name,
      timezone = excluded.timezone,
      is_default = excluded.is_default;

insert into public.group_members (group_id, profile_id, role, status)
select g.id, p.id, 'admin'::public.group_role, 'active'::public.member_status
from public.groups g
join public.profiles p on p.email = 'admin@example.com'
where g.slug = 'synclift-crew'
on conflict (group_id, profile_id) do update
  set role = excluded.role,
      status = excluded.status,
      updated_at = timezone('utc', now());
