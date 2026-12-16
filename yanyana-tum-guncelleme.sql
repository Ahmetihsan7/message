create table if not exists public.message_reads (
  room_id uuid not null references public.rooms(id) on delete cascade,
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (message_id, user_id)
);

create index if not exists message_reads_room_id_idx on public.message_reads (room_id);

create table if not exists public.room_typing (
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  typing_at timestamptz,
  primary key (room_id, user_id)
);

alter table public.message_reads enable row level security;
alter table public.room_typing enable row level security;
grant select on public.message_reads, public.room_typing to authenticated;

drop policy if exists "Room members can read receipts" on public.message_reads;
create policy "Room members can read receipts"
  on public.message_reads for select to authenticated
  using (public.is_room_member(room_id));

drop policy if exists "Room members can see typing" on public.room_typing;
create policy "Room members can see typing"
  on public.room_typing for select to authenticated
  using (public.is_room_member(room_id));

create or replace function public.mark_messages_read(p_room_id uuid, p_message_ids uuid[])
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or not public.is_room_member(p_room_id) then
    raise exception 'You are not a member of this conversation';
  end if;

  insert into public.message_reads (room_id, message_id, user_id)
    select m.room_id, m.id, auth.uid()
    from public.messages m
    where m.room_id = p_room_id
      and m.id = any(coalesce(p_message_ids, array[]::uuid[]))
      and m.sender_id <> auth.uid()
    on conflict on constraint message_reads_pkey do nothing;
end;
$$;

create or replace function public.set_room_typing(p_room_id uuid, p_typing boolean)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or not public.is_room_member(p_room_id) then
    raise exception 'You are not a member of this conversation';
  end if;
  if p_typing is null then
    raise exception 'Typing state is required';
  end if;

  insert into public.room_typing (room_id, user_id, typing_at)
    values (p_room_id, auth.uid(), case when p_typing then now() else null end)
    on conflict on constraint room_typing_pkey do update
      set typing_at = excluded.typing_at;
end;
$$;

revoke all on function public.mark_messages_read(uuid, uuid[]) from public;
revoke all on function public.set_room_typing(uuid, boolean) from public;
grant execute on function public.mark_messages_read(uuid, uuid[]) to authenticated;
grant execute on function public.set_room_typing(uuid, boolean) to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'message_reads'
  ) then
    alter publication supabase_realtime add table public.message_reads;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'room_typing'
  ) then
    alter publication supabase_realtime add table public.room_typing;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'room_members'
  ) then
    alter publication supabase_realtime add table public.room_members;
  end if;
end;
$$;


alter table public.messages add column if not exists message_kind text not null default 'text';
alter table public.messages add column if not exists attachment_path text;
alter table public.messages add column if not exists attachment_mime text;

alter table public.messages drop constraint if exists messages_attachment_check;
alter table public.messages add constraint messages_attachment_check check (
  (message_kind = 'text' and attachment_path is null and attachment_mime is null)
  or (
    message_kind = 'image'
    and attachment_path is not null
    and attachment_mime is not null
    and attachment_mime in ('image/jpeg', 'image/png', 'image/webp', 'image/gif')
    and attachment_path like room_id::text || '/' || sender_id::text || '/%'
  )
  or (
    message_kind = 'video'
    and attachment_path is not null
    and attachment_mime is not null
    and attachment_mime in ('video/mp4', 'video/webm', 'video/3gpp')
    and attachment_path like room_id::text || '/' || sender_id::text || '/%'
  )
  or (
    message_kind = 'audio'
    and attachment_path is not null
    and attachment_mime is not null
    and attachment_mime in ('audio/webm', 'audio/ogg', 'audio/mp4')
    and attachment_path like room_id::text || '/' || sender_id::text || '/%'
  )
);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'yanyana-chat-media',
  'yanyana-chat-media',
  false,
  52428800,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/3gpp', 'audio/webm', 'audio/ogg', 'audio/mp4']
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Yanyana members can read chat media" on storage.objects;
create policy "Yanyana members can read chat media"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'yanyana-chat-media'
    and exists (
      select 1 from public.room_members m
      where m.user_id = auth.uid()
        and m.room_id::text = (storage.foldername(name))[1]
    )
  );

drop policy if exists "Yanyana members can upload own chat media" on storage.objects;
create policy "Yanyana members can upload own chat media"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'yanyana-chat-media'
    and (storage.foldername(name))[2] = auth.uid()::text
    and exists (
      select 1 from public.room_members m
      where m.user_id = auth.uid()
        and m.room_id::text = (storage.foldername(name))[1]
    )
  );

drop policy if exists "Yanyana members can remove own uploads" on storage.objects;
create policy "Yanyana members can remove own uploads"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'yanyana-chat-media'
    and (storage.foldername(name))[2] = auth.uid()::text
    and exists (
      select 1 from public.room_members m
      where m.user_id = auth.uid()
        and m.room_id::text = (storage.foldername(name))[1]
    )
  );

drop policy if exists "Room members can send messages as themselves" on public.messages;
create policy "Room members can send messages as themselves"
  on public.messages for insert to authenticated
  with check (
    sender_id = auth.uid()
    and public.is_room_member(room_id)
    and (
      message_kind = 'text'
      or exists (
        select 1 from storage.objects o
        where o.bucket_id = 'yanyana-chat-media'
          and o.name = attachment_path
      )
    )
  );
update public.profiles
set display_name = username
where display_name is distinct from username;

update public.room_members rm
set display_name = p.username
from public.profiles p
where p.user_id = rm.user_id
  and rm.display_name is distinct from p.username;

create or replace function public.use_username_as_display_name()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.display_name := new.username;
  return new;
end;
$$;

revoke all on function public.use_username_as_display_name() from public;

drop trigger if exists profiles_use_username_as_display_name on public.profiles;
create trigger profiles_use_username_as_display_name
  before insert or update of username, display_name on public.profiles
  for each row execute function public.use_username_as_display_name();

create or replace function public.sync_room_member_username()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.room_members
  set display_name = new.username
  where user_id = new.user_id
    and display_name is distinct from new.username;
  return new;
end;
$$;

revoke all on function public.sync_room_member_username() from public;

drop trigger if exists profiles_sync_room_member_username on public.profiles;
create trigger profiles_sync_room_member_username
  after update of username on public.profiles
  for each row
  when (old.username is distinct from new.username)
  execute function public.sync_room_member_username();

alter table public.profiles
  add column if not exists avatar_preset text not null default 'initial',
  add column if not exists avatar_path text;
alter table public.profiles drop constraint if exists profiles_avatar_preset_check;
alter table public.profiles add constraint profiles_avatar_preset_check
  check (avatar_preset in ('initial', 'smile', 'cool', 'flower', 'cat', 'panda', 'rocket', 'star', 'forest', 'lake', 'dog', 'sports', 'classic'));

alter table public.room_members
  add column if not exists avatar_preset text not null default 'initial',
  add column if not exists avatar_path text;
alter table public.room_members drop constraint if exists room_members_avatar_preset_check;
alter table public.room_members add constraint room_members_avatar_preset_check
  check (avatar_preset in ('initial', 'smile', 'cool', 'flower', 'cat', 'panda', 'rocket', 'star', 'forest', 'lake', 'dog', 'sports', 'classic'));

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
