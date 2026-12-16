create extension if not exists pgcrypto;

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  display_name text not null,
  avatar_preset text not null default 'initial' check (avatar_preset in ('initial', 'smile', 'cool', 'flower', 'cat', 'panda', 'rocket', 'star', 'forest', 'lake', 'dog', 'sports', 'classic')),
  avatar_path text,
  created_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[a-z0-9_]{3,24}$'),
  constraint profiles_display_name_length check (char_length(btrim(display_name)) between 1 and 32)
);

create unique index if not exists profiles_username_lower_key
  on public.profiles (lower(username));

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  invite_code text not null unique,
  created_by uuid not null references auth.users(id) on delete cascade,
  chat_type text not null default 'group',
  name text,
  dm_key text,
  created_at timestamptz not null default now()
);

alter table public.rooms add column if not exists chat_type text not null default 'group';
alter table public.rooms add column if not exists name text;
alter table public.rooms add column if not exists dm_key text;
alter table public.rooms drop constraint if exists rooms_chat_type_check;
alter table public.rooms add constraint rooms_chat_type_check
  check (chat_type in ('direct', 'group'));
create unique index if not exists rooms_dm_key_key on public.rooms (dm_key);

create table if not exists public.room_members (
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 32),
  avatar_preset text not null default 'initial' check (avatar_preset in ('initial', 'smile', 'cool', 'flower', 'cat', 'panda', 'rocket', 'star', 'forest', 'lake', 'dog', 'sports', 'classic')),
  avatar_path text,
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 4000),
  created_at timestamptz not null default now()
);

create index if not exists room_members_user_id_idx on public.room_members (user_id);
create index if not exists messages_room_created_at_idx on public.messages (room_id, created_at);

alter table public.profiles enable row level security;
alter table public.rooms enable row level security;
alter table public.room_members enable row level security;
alter table public.messages enable row level security;

grant select, insert, update on public.profiles to authenticated;
grant select on public.rooms, public.room_members to authenticated;
grant select, insert on public.messages to authenticated;

create or replace function public.is_room_member(p_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.room_members rm
    where rm.room_id = p_room_id
      and rm.user_id = auth.uid()
  );
$$;

revoke all on function public.is_room_member(uuid) from public;
grant execute on function public.is_room_member(uuid) to authenticated;

drop policy if exists "Users can read their own profile" on public.profiles;
create policy "Users can read their own profile"
  on public.profiles for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "Users can create their own profile" on public.profiles;
create policy "Users can create their own profile"
  on public.profiles for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Members can read their rooms" on public.rooms;
create policy "Members can read their rooms"
  on public.rooms for select to authenticated
  using (public.is_room_member(id));

drop policy if exists "Room members can read memberships" on public.room_members;
create policy "Room members can read memberships"
  on public.room_members for select to authenticated
  using (user_id = auth.uid() or public.is_room_member(room_id));

drop policy if exists "Room members can read messages" on public.messages;
create policy "Room members can read messages"
  on public.messages for select to authenticated
  using (public.is_room_member(room_id));

drop policy if exists "Room members can send messages as themselves" on public.messages;
create policy "Room members can send messages as themselves"
  on public.messages for insert to authenticated
  with check (sender_id = auth.uid() and public.is_room_member(room_id));

drop function if exists public.search_users(text);
create or replace function public.search_users(p_query text)
returns table(user_id uuid, username text, display_name text, avatar_preset text, avatar_path text)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  clean_query text := lower(regexp_replace(btrim(coalesce(p_query, '')), '^@', ''));
begin
  if auth.uid() is null then
    raise exception 'Sign in is required';
  end if;
  if char_length(clean_query) < 2 or clean_query !~ '^[a-z0-9_]{2,24}$' then
    raise exception 'Search query must contain at least two username characters';
  end if;

  return query
    select p.user_id, p.username, p.display_name, p.avatar_preset, p.avatar_path
    from public.profiles p
    where p.user_id <> auth.uid()
      and p.username like clean_query || '%'
    order by p.username
    limit 20;
end;
$$;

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

drop function if exists public.join_room(text, text);

create or replace function public.join_room(p_invite_code text)
returns table(room_id uuid, invite_code text)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  found_room_id uuid;
  found_code text;
  room_kind text;
  display_name text;
begin
  if auth.uid() is null then
    raise exception 'Sign in is required';
  end if;

  select p.display_name into display_name
  from public.profiles p
  where p.user_id = auth.uid();
  if display_name is null then
    raise exception 'Create a profile before joining a group';
  end if;

  select r.id, r.invite_code, r.chat_type
    into found_room_id, found_code, room_kind
    from public.rooms r
    where r.invite_code = lower(btrim(p_invite_code))
    for update;
  if found_room_id is null or room_kind <> 'group' then
    raise exception 'Group invite code not found';
  end if;

  insert into public.room_members (room_id, user_id, display_name)
    values (found_room_id, auth.uid(), display_name)
    on conflict (room_id, user_id) do update
      set display_name = excluded.display_name;

  return query select found_room_id, found_code;
end;
$$;

revoke all on function public.search_users(text) from public;
revoke all on function public.create_direct_chat(uuid) from public;
revoke all on function public.create_group_chat(text, uuid[]) from public;
revoke all on function public.join_room(text) from public;
grant execute on function public.search_users(text) to authenticated;
grant execute on function public.create_direct_chat(uuid) to authenticated;
grant execute on function public.create_group_chat(text, uuid[]) to authenticated;
grant execute on function public.join_room(text) to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end;
$$;
