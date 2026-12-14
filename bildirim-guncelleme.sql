create extension if not exists pg_net with schema extensions;
create extension if not exists supabase_vault cascade;

create table if not exists public.push_subscriptions (
  endpoint text primary key check (char_length(endpoint) between 1 and 2048),
  user_id uuid not null references auth.users(id) on delete cascade,
  p256dh text not null check (char_length(p256dh) between 1 and 256),
  auth_key text not null check (char_length(auth_key) between 1 and 256),
  updated_at timestamptz not null default now()
);

create index if not exists push_subscriptions_user_id_idx
  on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;
grant select, insert, update, delete on public.push_subscriptions to authenticated;
grant select, delete on public.push_subscriptions to service_role;
grant select (id) on public.messages to service_role;

drop policy if exists "Users can read their push subscriptions" on public.push_subscriptions;
create policy "Users can read their push subscriptions"
  on public.push_subscriptions for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "Users can add their push subscriptions" on public.push_subscriptions;
create policy "Users can add their push subscriptions"
  on public.push_subscriptions for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Users can update their push subscriptions" on public.push_subscriptions;
create policy "Users can update their push subscriptions"
  on public.push_subscriptions for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "Users can remove their push subscriptions" on public.push_subscriptions;
create policy "Users can remove their push subscriptions"
  on public.push_subscriptions for delete to authenticated
  using (user_id = auth.uid());

create or replace function public.yanyana_init_push_config(
  p_public_key text, p_private_key text, p_endpoint text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  keys jsonb;
begin
  if p_public_key is null or p_private_key is null
     or p_public_key !~ '^[A-Za-z0-9_-]{80,100}$'
     or p_private_key !~ '^[A-Za-z0-9_-]{40,50}$'
     or p_endpoint is null
     or p_endpoint !~ '^https://[a-z0-9]+\.supabase\.co/functions/v1/yanyana-push$' then
    raise exception 'Invalid push configuration';
  end if;
  perform pg_advisory_xact_lock(hashtext('yanyana_push_config'));
  select decrypted_secret::jsonb into keys
    from vault.decrypted_secrets where name = 'yanyana_push_vapid';
  if keys is null then
    keys := jsonb_build_object('publicKey', p_public_key, 'privateKey', p_private_key);
    perform vault.create_secret(keys::text, 'yanyana_push_vapid');
  end if;
  if not exists (select 1 from vault.decrypted_secrets where name = 'yanyana_push_webhook') then
    perform vault.create_secret(
      replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
      'yanyana_push_webhook'
    );
  end if;
  if not exists (select 1 from vault.decrypted_secrets where name = 'yanyana_push_endpoint') then
    perform vault.create_secret(p_endpoint, 'yanyana_push_endpoint');
  end if;
  return keys;
end;
$$;

create or replace function public.yanyana_validate_push_webhook(p_secret text)
returns boolean
language sql
security definer
set search_path = public, pg_temp
as $$
  select p_secret is not null and exists (
    select 1 from vault.decrypted_secrets
    where name = 'yanyana_push_webhook' and decrypted_secret = p_secret
  );
$$;

create or replace function public.yanyana_push_recipients(p_message_id uuid)
returns table(endpoint text, p256dh text, auth_key text)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select s.endpoint, s.p256dh, s.auth_key
  from public.messages m
  join public.room_members member on member.room_id = m.room_id and member.user_id <> m.sender_id
  join public.push_subscriptions s on s.user_id = member.user_id
  where m.id = p_message_id;
$$;

revoke all on function public.yanyana_init_push_config(text, text, text) from public, anon, authenticated;
revoke all on function public.yanyana_validate_push_webhook(text) from public, anon, authenticated;
revoke all on function public.yanyana_push_recipients(uuid) from public, anon, authenticated;
grant execute on function public.yanyana_init_push_config(text, text, text) to service_role;
grant execute on function public.yanyana_validate_push_webhook(text) to service_role;
grant execute on function public.yanyana_push_recipients(uuid) to service_role;

create or replace function public.yanyana_enqueue_message_push()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  endpoint text;
  webhook_secret text;
begin
  begin
    select decrypted_secret into endpoint
      from vault.decrypted_secrets where name = 'yanyana_push_endpoint';
    select decrypted_secret into webhook_secret
      from vault.decrypted_secrets where name = 'yanyana_push_webhook';
    if endpoint is null or webhook_secret is null then return new; end if;
    perform net.http_post(
      url := endpoint,
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-yanyana-webhook', webhook_secret),
      body := jsonb_build_object('action', 'message', 'messageId', new.id),
      timeout_milliseconds := 30000
    );
  exception when others then
    raise warning 'Message notification could not be queued: %', sqlerrm;
  end;
  return new;
end;
$$;

revoke all on function public.yanyana_enqueue_message_push() from public, anon, authenticated;
drop trigger if exists yanyana_message_push on public.messages;
create trigger yanyana_message_push after insert on public.messages
  for each row execute function public.yanyana_enqueue_message_push();
