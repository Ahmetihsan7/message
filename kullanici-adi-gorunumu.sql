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
