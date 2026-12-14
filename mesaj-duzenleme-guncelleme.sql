alter table public.messages add column if not exists edited_at timestamptz;

create or replace function public.edit_message(
  p_room_id uuid,
  p_message_id uuid,
  p_body text,
  p_original_body text,
  p_expected_edited_at timestamptz
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  updated_message public.messages;
begin
  if auth.uid() is null or not public.is_room_member(p_room_id) then
    raise exception 'You are not a member of this conversation';
  end if;
  if p_body is null or char_length(btrim(p_body)) not between 1 and 4000 then
    raise exception 'Message must contain between 1 and 4000 characters';
  end if;

  update public.messages
  set body = btrim(p_body), edited_at = clock_timestamp()
  where id = p_message_id
    and room_id = p_room_id
    and sender_id = auth.uid()
    and body = p_original_body
    and edited_at is not distinct from p_expected_edited_at
  returning * into updated_message;
  if not found then
    raise exception 'Message not found, not yours, or changed since editing started';
  end if;
  return to_jsonb(updated_message);
end;
$$;

revoke all on function public.edit_message(uuid, uuid, text, text, timestamptz) from public, anon, authenticated;
grant execute on function public.edit_message(uuid, uuid, text, text, timestamptz) to authenticated;
