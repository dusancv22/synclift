create or replace function public.update_current_profile(
  p_display_name text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_display_name text;
begin
  v_user_id := auth.uid();

  if v_user_id is null then
    raise exception 'You must be signed in to update your profile.';
  end if;

  if not exists (
    select 1
    from public.profiles p
    where p.id = v_user_id
  ) then
    raise exception 'Profile not found.';
  end if;

  v_display_name := nullif(trim(coalesce(p_display_name, '')), '');

  update public.profiles
  set
    display_name = coalesce(v_display_name, display_name),
    updated_at = timezone('utc', now())
  where id = v_user_id;

  return v_user_id;
end;
$$;

create or replace function public.set_current_profile_avatar(
  p_avatar_url text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_avatar_url text;
begin
  v_user_id := auth.uid();

  if v_user_id is null then
    raise exception 'You must be signed in to update your avatar.';
  end if;

  if not exists (
    select 1
    from public.profiles p
    where p.id = v_user_id
  ) then
    raise exception 'Profile not found.';
  end if;

  v_avatar_url := nullif(trim(coalesce(p_avatar_url, '')), '');

  update public.profiles
  set
    avatar_url = v_avatar_url,
    updated_at = timezone('utc', now())
  where id = v_user_id;

  return v_user_id;
end;
$$;

grant execute on function public.update_current_profile(text) to authenticated;
grant execute on function public.set_current_profile_avatar(text) to authenticated;
