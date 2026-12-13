alter table public.messages add column if not exists reply_to_id uuid;

create unique index if not exists messages_id_room_id_key
  on public.messages (id, room_id);

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.messages'::regclass
      and conname = 'messages_reply_same_room_fkey'
  ) then
    alter table public.messages
      add constraint messages_reply_same_room_fkey
      foreign key (reply_to_id, room_id)
      references public.messages (id, room_id);
  end if;
end;
$$;

create table if not exists public.message_reactions (
  message_id uuid not null,
  room_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  emoji text check (emoji is null or char_length(emoji) between 1 and 64),
  updated_at timestamptz not null default now(),
  primary key (message_id, user_id),
  foreign key (message_id, room_id) references public.messages (id, room_id) on delete cascade
);

create index if not exists message_reactions_room_id_idx
  on public.message_reactions (room_id);

alter table public.message_reactions enable row level security;
revoke all on public.message_reactions from anon, authenticated;
grant select on public.message_reactions to authenticated;

drop policy if exists "Room members can read reactions" on public.message_reactions;
create policy "Room members can read reactions"
  on public.message_reactions for select to authenticated
  using (public.is_room_member(room_id));

create or replace function public.set_message_reaction(
  p_room_id uuid, p_message_id uuid, p_emoji text
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or not public.is_room_member(p_room_id) then
    raise exception 'You are not a member of this conversation';
  end if;
  if p_emoji is not null and char_length(p_emoji) not between 1 and 64 then
    raise exception 'Reaction must contain between 1 and 64 characters';
  end if;
  if not exists (
    select 1 from public.messages
    where id = p_message_id and room_id = p_room_id
  ) then
    raise exception 'Message not found in this conversation';
  end if;

  insert into public.message_reactions (room_id, message_id, user_id, emoji)
    values (p_room_id, p_message_id, auth.uid(), p_emoji)
    on conflict (message_id, user_id) do update
      set emoji = excluded.emoji, updated_at = now();
end;
$$;

revoke all on function public.set_message_reaction(uuid, uuid, text) from public;
grant execute on function public.set_message_reaction(uuid, uuid, text) to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'message_reactions'
  ) then
    alter publication supabase_realtime add table public.message_reactions;
  end if;
end;
$$;
