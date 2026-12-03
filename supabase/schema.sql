-- =============================================================================
-- Meetboxd — Supabase / PostgreSQL schema
-- Tables: profiles, swipes, matches, messages  (+ RLS, triggers, realtime,
--         the `portraits` storage bucket)
-- Run in the Supabase SQL editor or with `supabase db push`. Idempotent: safe
-- to run again on an existing project; v1.0 upgrades are applied in place.
-- Auth: enable "Anonymous sign-ins" (guest sessions) and "Email" (magic link /
-- 6-digit code) under Auth → Providers. See DEPLOYMENT.md.
-- =============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.match_mode as enum ('date', 'buddy', 'both');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.swipe_action as enum ('like', 'pass', 'super');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.message_kind as enum ('text', 'film', 'invite');
exception when duplicate_object then null; end $$;

-- v1.0: screening invites. (ADD VALUE IF NOT EXISTS is a no-op when present.)
alter type public.message_kind add value if not exists 'invite';

-- ---------------------------------------------------------------------------
-- profiles — one row per auth user
-- Films are stored as JSONB snapshots ({id,title,originalTitle,year,director,
-- genres,runtime,country,posterUrl,still,imdbId,imdbRating,tmdbId}) so cards
-- render without extra joins.
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id                  uuid primary key references auth.users (id) on delete cascade,
  username            text not null unique check (username ~ '^[a-z0-9._]{3,20}$'),
  display_name        text not null check (char_length(display_name) between 1 and 60),
  age                 smallint not null check (age between 18 and 120),
  city                text not null check (char_length(city) between 1 and 80),
  letterboxd_username text check (letterboxd_username is null or letterboxd_username ~ '^[A-Za-z0-9_]{1,40}$'),
  bio                 text not null default '' check (char_length(bio) <= 500),
  mode                public.match_mode not null default 'both',
  four_favorites      jsonb not null check (jsonb_typeof(four_favorites) = 'array' and jsonb_array_length(four_favorites) = 4),
  top_five            jsonb check (top_five is null or jsonb_typeof(top_five) = 'array'),
  watchlist           jsonb not null default '[]'::jsonb,  -- Film[] (≤ 8), checked by profiles_watchlist_shape
  favorite_directors  text[] not null default '{}' check (cardinality(favorite_directors) <= 3),
  genres              text[] not null default '{}',
  hot_take            text check (hot_take is null or char_length(hot_take) <= 280),
  last_watched        jsonb,           -- { film: Film, rating: 0.5..5 }
  double_feature      jsonb,           -- { film: Film, note?: string }
  eras                text[] not null default '{}',
  vibes               text[] not null default '{}',
  photo_url           text,  -- portrait URL (use Supabase Storage in production; demo uploads are data URLs)
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- Upgrading from the first schema: portraits replace the old accent colour.
alter table public.profiles add column if not exists photo_url text;

-- v1.0: watchlists ("BOTH WANT TO SEE").
alter table public.profiles add column if not exists watchlist jsonb not null default '[]'::jsonb;
do $$ begin
  alter table public.profiles add constraint profiles_watchlist_shape
    check (jsonb_typeof(watchlist) = 'array' and jsonb_array_length(watchlist) <= 8);
exception when duplicate_object then null; end $$;

create index if not exists profiles_mode_idx on public.profiles (mode);
create index if not exists profiles_genres_idx on public.profiles using gin (genres);

-- ---------------------------------------------------------------------------
-- swipes — one decision per (swiper, swipee)
-- ---------------------------------------------------------------------------
create table if not exists public.swipes (
  swiper_id  uuid not null references public.profiles (id) on delete cascade,
  swipee_id  uuid not null references public.profiles (id) on delete cascade,
  action     public.swipe_action not null,
  created_at timestamptz not null default now(),
  primary key (swiper_id, swipee_id),
  check (swiper_id <> swipee_id)
);

create index if not exists swipes_swipee_idx on public.swipes (swipee_id, action);

-- ---------------------------------------------------------------------------
-- matches — created by trigger on mutual like; user_a < user_b keeps pairs unique
-- ---------------------------------------------------------------------------
create table if not exists public.matches (
  id              uuid primary key default gen_random_uuid(),
  user_a          uuid not null references public.profiles (id) on delete cascade,
  user_b          uuid not null references public.profiles (id) on delete cascade,
  score           smallint check (score between 0 and 100),
  via             public.swipe_action not null default 'like',
  a_last_read_at  timestamptz not null default now(),
  b_last_read_at  timestamptz not null default now(),
  created_at      timestamptz not null default now(),
  check (user_a < user_b),
  unique (user_a, user_b)
);

create index if not exists matches_user_a_idx on public.matches (user_a);
create index if not exists matches_user_b_idx on public.matches (user_b);

-- ---------------------------------------------------------------------------
-- messages — text, film card or screening invite
-- invite = { films: Film[1..2], format: cinema|mubi|home, venue?, when, note?, status: pending|accepted }
-- ---------------------------------------------------------------------------
create table if not exists public.messages (
  id         uuid primary key default gen_random_uuid(),
  match_id   uuid not null references public.matches (id) on delete cascade,
  sender_id  uuid not null references public.profiles (id) on delete cascade,
  kind       public.message_kind not null default 'text',
  body       text check (body is null or char_length(body) <= 2000),
  film       jsonb,
  invite     jsonb,
  created_at timestamptz not null default now()
);

-- v1.0: invites. Compare kind as text so this works in the same transaction
-- that added the enum value.
alter table public.messages add column if not exists invite jsonb;
alter table public.messages drop constraint if exists messages_check;
alter table public.messages drop constraint if exists messages_kind_payload;
alter table public.messages add constraint messages_kind_payload check (
  (kind::text = 'text' and body is not null)
  or (kind::text = 'film' and film is not null)
  or (kind::text = 'invite' and invite is not null
      and jsonb_typeof(invite -> 'films') = 'array'
      and jsonb_array_length(invite -> 'films') between 1 and 2
      and invite ->> 'status' in ('pending', 'accepted'))
);

create index if not exists messages_match_idx on public.messages (match_id, created_at);

-- ---------------------------------------------------------------------------
-- Helpers & triggers
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

create or replace function public.is_match_participant(p_match uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.matches m
    where m.id = p_match and auth.uid() in (m.user_a, m.user_b)
  );
$$;

-- Mutual like (or Double Feature invite) → create a match.
create or replace function public.handle_swipe() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  reciprocal public.swipe_action;
begin
  if new.action = 'pass' then
    return new;
  end if;

  select s.action into reciprocal
  from public.swipes s
  where s.swiper_id = new.swipee_id and s.swipee_id = new.swiper_id;

  if reciprocal is not null and reciprocal <> 'pass' then
    insert into public.matches (user_a, user_b, via)
    values (least(new.swiper_id, new.swipee_id), greatest(new.swiper_id, new.swipee_id),
            case when 'super' in (new.action, reciprocal) then 'super'::public.swipe_action else 'like'::public.swipe_action end)
    on conflict (user_a, user_b) do nothing;
  end if;
  return new;
end $$;

drop trigger if exists swipes_after_insert on public.swipes;
create trigger swipes_after_insert after insert or update on public.swipes
  for each row execute function public.handle_swipe();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.swipes   enable row level security;
alter table public.matches  enable row level security;
alter table public.messages enable row level security;

-- profiles: any signed-in user can browse; you can only write your own row.
drop policy if exists "profiles are readable by signed-in users" on public.profiles;
create policy "profiles are readable by signed-in users" on public.profiles
  for select to authenticated using (true);

drop policy if exists "insert own profile" on public.profiles;
create policy "insert own profile" on public.profiles
  for insert to authenticated with check (id = auth.uid());

drop policy if exists "update own profile" on public.profiles;
create policy "update own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "delete own profile" on public.profiles;
create policy "delete own profile" on public.profiles
  for delete to authenticated using (id = auth.uid());

-- swipes: private to the swiper. Nobody can see who passed on them.
drop policy if exists "read own swipes" on public.swipes;
create policy "read own swipes" on public.swipes
  for select to authenticated using (swiper_id = auth.uid());

drop policy if exists "insert own swipes" on public.swipes;
create policy "insert own swipes" on public.swipes
  for insert to authenticated with check (swiper_id = auth.uid());

drop policy if exists "update own swipes" on public.swipes;
create policy "update own swipes" on public.swipes
  for update to authenticated using (swiper_id = auth.uid()) with check (swiper_id = auth.uid());

drop policy if exists "delete own swipes" on public.swipes;
create policy "delete own swipes" on public.swipes
  for delete to authenticated using (swiper_id = auth.uid());

-- matches: visible to both participants; only read-receipt columns are writable.
drop policy if exists "participants read matches" on public.matches;
create policy "participants read matches" on public.matches
  for select to authenticated using (auth.uid() in (user_a, user_b));

drop policy if exists "participants update read state" on public.matches;
create policy "participants update read state" on public.matches
  for update to authenticated using (auth.uid() in (user_a, user_b)) with check (auth.uid() in (user_a, user_b));

drop policy if exists "participants unmatch" on public.matches;
create policy "participants unmatch" on public.matches
  for delete to authenticated using (auth.uid() in (user_a, user_b));

revoke insert, update on public.matches from authenticated, anon;
grant update (a_last_read_at, b_last_read_at) on public.matches to authenticated;

-- messages: participants read; you can only send as yourself into your matches.
drop policy if exists "participants read messages" on public.messages;
create policy "participants read messages" on public.messages
  for select to authenticated using (public.is_match_participant(match_id));

drop policy if exists "participants send messages" on public.messages;
create policy "participants send messages" on public.messages
  for insert to authenticated with check (sender_id = auth.uid() and public.is_match_participant(match_id));

revoke update on public.messages from authenticated, anon;

-- v1.0: either participant may flip a screening invite's status (accept / un-accept).
grant update (invite) on public.messages to authenticated;
drop policy if exists "participants answer invites" on public.messages;
create policy "participants answer invites" on public.messages
  for update to authenticated
  using (public.is_match_participant(match_id) and kind::text = 'invite')
  with check (public.is_match_participant(match_id) and kind::text = 'invite');

-- ---------------------------------------------------------------------------
-- Realtime: stream new messages and matches to clients
-- ---------------------------------------------------------------------------
do $$ begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null; when undefined_object then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.matches;
exception when duplicate_object then null; when undefined_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Storage: public `portraits` bucket, each user writes only under <uid>/…
-- (optional: without it, portraits are stored as downscaled JPEG data URLs)
-- ---------------------------------------------------------------------------
do $$ begin
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('portraits', 'portraits', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
  on conflict (id) do nothing;

  drop policy if exists "portraits are public" on storage.objects;
  create policy "portraits are public" on storage.objects
    for select using (bucket_id = 'portraits');

  drop policy if exists "upload own portrait" on storage.objects;
  create policy "upload own portrait" on storage.objects
    for insert to authenticated
    with check (bucket_id = 'portraits' and (storage.foldername(name))[1] = auth.uid()::text);

  drop policy if exists "replace own portrait" on storage.objects;
  create policy "replace own portrait" on storage.objects
    for update to authenticated
    using (bucket_id = 'portraits' and (storage.foldername(name))[1] = auth.uid()::text);

  drop policy if exists "delete own portrait" on storage.objects;
  create policy "delete own portrait" on storage.objects
    for delete to authenticated
    using (bucket_id = 'portraits' and (storage.foldername(name))[1] = auth.uid()::text);
exception when undefined_table or invalid_schema_name then
  raise notice 'storage schema not available: skipping the portraits bucket';
end $$;
