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
