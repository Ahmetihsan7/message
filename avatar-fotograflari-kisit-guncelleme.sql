begin;

alter table public.profiles
  drop constraint if exists profiles_avatar_preset_check;
alter table public.profiles
  add constraint profiles_avatar_preset_check
  check (avatar_preset in (
    'initial', 'forest', 'lake', 'dog', 'cat', 'sports', 'classic',
    'smile', 'cool', 'flower', 'panda', 'rocket', 'star'
  ));

alter table public.room_members
  drop constraint if exists room_members_avatar_preset_check;
alter table public.room_members
  add constraint room_members_avatar_preset_check
  check (avatar_preset in (
    'initial', 'forest', 'lake', 'dog', 'cat', 'sports', 'classic',
    'smile', 'cool', 'flower', 'panda', 'rocket', 'star'
  ));

commit;
