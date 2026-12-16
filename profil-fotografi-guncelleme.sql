alter table public.profiles
  add column if not exists avatar_preset text not null default 'initial',
  add column if not exists avatar_path text;
alter table public.profiles drop constraint if exists profiles_avatar_preset_check;
alter table public.profiles add constraint profiles_avatar_preset_check
  check (avatar_preset in ('initial', 'smile', 'cool', 'flower', 'cat', 'panda', 'rocket', 'star'));

alter table public.room_members
  add column if not exists avatar_preset text not null default 'initial',
  add column if not exists avatar_path text;
alter table public.room_members drop constraint if exists room_members_avatar_preset_check;
alter table public.room_members add constraint room_members_avatar_preset_check
  check (avatar_preset in ('initial', 'smile', 'cool', 'flower', 'cat', 'panda', 'rocket', 'star'));

update public.room_members rm
set display_name = p.username,
    avatar_preset = p.avatar_preset,
    avatar_path = p.avatar_path
from public.profiles p
where p.user_id = rm.user_id
  and (
    rm.display_name is distinct from p.username
    or rm.avatar_preset is distinct from p.avatar_preset
    or rm.avatar_path is distinct from p.avatar_path
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('yanyana-avatars', 'yanyana-avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Yanyana avatars are public" on storage.objects;
create policy "Yanyana avatars are public"
  on storage.objects for select to public
  using (bucket_id = 'yanyana-avatars');

drop policy if exists "Yanyana users can upload own profile avatars" on storage.objects;
create policy "Yanyana users can upload own profile avatars"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'yanyana-avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Yanyana users can update own profile avatars" on storage.objects;
create policy "Yanyana users can update own profile avatars"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'yanyana-avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'yanyana-avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Yanyana users can delete own profile avatars" on storage.objects;
create policy "Yanyana users can delete own profile avatars"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'yanyana-avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create or replace function public.copy_profile_to_room_member()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  profile_username text;
begin
  select p.username, p.avatar_preset, p.avatar_path
  into profile_username, new.avatar_preset, new.avatar_path
  from public.profiles p
  where p.user_id = new.user_id;
  if not found then
    raise exception 'Profile not found for room member';
  end if;
  new.display_name := profile_username;
  return new;
end;
$$;

revoke all on function public.copy_profile_to_room_member() from public;

drop trigger if exists room_members_copy_profile_on_insert on public.room_members;
create trigger room_members_copy_profile_on_insert
  before insert on public.room_members
  for each row execute function public.copy_profile_to_room_member();

create or replace function public.sync_room_member_profile()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.room_members
  set display_name = new.username,
      avatar_preset = new.avatar_preset,
      avatar_path = new.avatar_path
  where user_id = new.user_id
    and (
      display_name is distinct from new.username
      or avatar_preset is distinct from new.avatar_preset
      or avatar_path is distinct from new.avatar_path
    );
  return new;
end;
$$;

revoke all on function public.sync_room_member_profile() from public;

drop trigger if exists profiles_sync_room_member_username on public.profiles;
drop trigger if exists profiles_sync_room_member_profile on public.profiles;
create trigger profiles_sync_room_member_profile
  after insert or update of username, avatar_preset, avatar_path on public.profiles
  for each row execute function public.sync_room_member_profile();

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

revoke all on function public.search_users(text) from public;
grant execute on function public.search_users(text) to authenticated;
