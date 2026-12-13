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
