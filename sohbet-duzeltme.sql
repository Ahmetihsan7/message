create or replace function public.create_direct_chat(p_user_id uuid)
returns table(room_id uuid, invite_code text)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  pair_key text;
  new_room_id uuid;
  new_code text;
begin
  if auth.uid() is null then
    raise exception 'Sign in is required';
  end if;
  if p_user_id is null or p_user_id = auth.uid() then
    raise exception 'Choose another user';
  end if;
  if not exists (select 1 from public.profiles p where p.user_id = auth.uid())
     or not exists (select 1 from public.profiles p where p.user_id = p_user_id) then
    raise exception 'Both users must have a profile';
  end if;

  pair_key := least(auth.uid(), p_user_id)::text || ':' || greatest(auth.uid(), p_user_id)::text;
  new_code := replace(pg_catalog.gen_random_uuid()::text, '-', '');
  insert into public.rooms (invite_code, created_by, chat_type, dm_key)
    values (new_code, auth.uid(), 'direct', pair_key)
    on conflict (dm_key) do nothing
    returning id into new_room_id;

  if new_room_id is null then
    select r.id into new_room_id from public.rooms r where r.dm_key = pair_key;
  end if;

  insert into public.room_members (room_id, user_id, display_name)
    select new_room_id, p.user_id, p.display_name
    from public.profiles p
    where p.user_id in (auth.uid(), p_user_id)
    on conflict on constraint room_members_pkey do update
      set display_name = excluded.display_name;

  select r.invite_code into new_code from public.rooms r where r.id = new_room_id;
  return query select new_room_id, new_code;
end;
$$;

create or replace function public.create_group_chat(p_name text, p_user_ids uuid[])
returns table(room_id uuid, invite_code text)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  clean_name text := btrim(p_name);
  new_room_id uuid;
  new_code text;
  requested_count integer;
  profile_count integer;
begin
  if auth.uid() is null then
    raise exception 'Sign in is required';
  end if;
  if clean_name is null or char_length(clean_name) not between 1 and 50 then
    raise exception 'Group name must be between 1 and 50 characters';
  end if;
  if not exists (select 1 from public.profiles p where p.user_id = auth.uid()) then
    raise exception 'Create a profile before starting a group';
  end if;

  select count(distinct listed.user_id) into requested_count
  from unnest(coalesce(p_user_ids, array[]::uuid[])) as listed(user_id)
  where listed.user_id <> auth.uid();
  if requested_count < 1 then
    raise exception 'Choose at least one other member';
  end if;

  select count(*) into profile_count
  from public.profiles p
  where p.user_id <> auth.uid()
    and p.user_id = any(coalesce(p_user_ids, array[]::uuid[]));
  if profile_count <> requested_count then
    raise exception 'One or more selected users could not be found';
  end if;

  new_code := replace(pg_catalog.gen_random_uuid()::text, '-', '');
  insert into public.rooms (invite_code, created_by, chat_type, name)
    values (new_code, auth.uid(), 'group', clean_name)
    returning id into new_room_id;

  insert into public.room_members (room_id, user_id, display_name)
    select new_room_id, p.user_id, p.display_name
    from public.profiles p
    where p.user_id = auth.uid()
       or p.user_id = any(coalesce(p_user_ids, array[]::uuid[]));

  return query select new_room_id, new_code;
end;
$$;
