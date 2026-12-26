-- SATORI: KELİME AVI — Phase 2 Supabase Schema
-- Covers WR- Duel rooms (matchmaking, real-time scores, room state, active players) and Leaderboard.

-- 1. Duel Rooms
create table if not exists public.duel_rooms (
  id bigint generated always as identity primary key,
  room_code text not null unique check (room_code ~ '^WR-[A-Z0-9]{4,8}$'),
  status text not null default 'waiting' check (status in ('waiting', 'playing', 'finished')),
  host_player_id text not null check (char_length(host_player_id) >= 4),
  question_ids jsonb not null default '[]'::jsonb,
  current_question_index integer not null default 0 check (current_question_index >= 0),
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_duel_rooms_status_created
  on public.duel_rooms (status, created_at desc);

-- 2. Active Players in Duel Rooms
create table if not exists public.duel_players (
  id bigint generated always as identity primary key,
  room_id bigint not null references public.duel_rooms(id) on delete cascade,
  player_id text not null check (char_length(player_id) >= 4),
  display_name text not null check (char_length(trim(display_name)) between 1 and 24),
  score integer not null default 0 check (score >= 0),
  correct_count integer not null default 0 check (correct_count >= 0),
  current_index integer not null default 0 check (current_index >= 0),
  is_ready boolean not null default false,
  is_finished boolean not null default false,
  joined_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (room_id, player_id)
);

create index if not exists idx_duel_players_room_id
  on public.duel_players (room_id);

-- 3. Duel Answers Log
create table if not exists public.duel_answers (
  id bigint generated always as identity primary key,
  room_id bigint not null references public.duel_rooms(id) on delete cascade,
  player_id text not null check (char_length(player_id) >= 4),
  question_id text not null,
  solved boolean not null default false,
  revealed_count integer not null default 0 check (revealed_count >= 0),
  points_earned integer not null default 0 check (points_earned >= 0),
  answered_at timestamptz not null default now()
);

create index if not exists idx_duel_answers_room_player
  on public.duel_answers (room_id, player_id);

-- 4. Global Leaderboard
create table if not exists public.leaderboard_entries (
  id bigint generated always as identity primary key,
  player_id text not null check (char_length(player_id) >= 4),
  display_name text not null check (char_length(trim(display_name)) between 1 and 24),
  mode text not null check (mode in ('solo', 'duel')),
  score integer not null check (score >= 0),
  correct_count integer not null default 0 check (correct_count >= 0),
  total_questions integer not null default 14 check (total_questions > 0),
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  room_code text,
  created_at timestamptz not null default now()
);

create index if not exists idx_leaderboard_mode_score
  on public.leaderboard_entries (mode, score desc, created_at desc);

-- 5. Updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_duel_rooms_updated_at on public.duel_rooms;
create trigger trg_duel_rooms_updated_at
  before update on public.duel_rooms
  for each row execute function public.set_updated_at();

drop trigger if exists trg_duel_players_updated_at on public.duel_players;
create trigger trg_duel_players_updated_at
  before update on public.duel_players
  for each row execute function public.set_updated_at();

-- 6. Row Level Security (RLS)
alter table public.duel_rooms enable row level security;
alter table public.duel_players enable row level security;
alter table public.duel_answers enable row level security;
alter table public.leaderboard_entries enable row level security;

-- Explicit Data API grants
grant usage on schema public to anon, authenticated;
grant select, insert, update on public.duel_rooms to anon, authenticated;
grant select, insert, update on public.duel_players to anon, authenticated;
grant select, insert on public.duel_answers to anon, authenticated;
grant select, insert on public.leaderboard_entries to anon, authenticated;

-- RLS Policies for duel_rooms
drop policy if exists "duel_rooms_select" on public.duel_rooms;
create policy "duel_rooms_select" on public.duel_rooms
  for select to anon, authenticated
  using (true);

drop policy if exists "duel_rooms_insert" on public.duel_rooms;
create policy "duel_rooms_insert" on public.duel_rooms
  for insert to anon, authenticated
  with check (room_code ~ '^WR-[A-Z0-9]{4,8}$');

drop policy if exists "duel_rooms_update" on public.duel_rooms;
create policy "duel_rooms_update" on public.duel_rooms
  for update to anon, authenticated
  using (true)
  with check (status in ('waiting', 'playing', 'finished'));

-- RLS Policies for duel_players
drop policy if exists "duel_players_select" on public.duel_players;
create policy "duel_players_select" on public.duel_players
  for select to anon, authenticated
  using (true);

drop policy if exists "duel_players_insert" on public.duel_players;
create policy "duel_players_insert" on public.duel_players
  for insert to anon, authenticated
  with check (char_length(trim(display_name)) between 1 and 24);

drop policy if exists "duel_players_update" on public.duel_players;
create policy "duel_players_update" on public.duel_players
  for update to anon, authenticated
  using (true)
  with check (score >= 0 and correct_count >= 0);

-- RLS Policies for duel_answers
drop policy if exists "duel_answers_select" on public.duel_answers;
create policy "duel_answers_select" on public.duel_answers
  for select to anon, authenticated
  using (true);

drop policy if exists "duel_answers_insert" on public.duel_answers;
create policy "duel_answers_insert" on public.duel_answers
  for insert to anon, authenticated
  with check (points_earned >= 0);

-- RLS Policies for leaderboard_entries (append-only)
drop policy if exists "leaderboard_select" on public.leaderboard_entries;
create policy "leaderboard_select" on public.leaderboard_entries
  for select to anon, authenticated
  using (true);

drop policy if exists "leaderboard_insert" on public.leaderboard_entries;
create policy "leaderboard_insert" on public.leaderboard_entries
  for insert to anon, authenticated
  with check (score >= 0 and char_length(trim(display_name)) between 1 and 24);

-- 7. Enable Supabase Realtime on duel tables
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'duel_rooms'
  ) then
    alter publication supabase_realtime add table public.duel_rooms;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'duel_players'
  ) then
    alter publication supabase_realtime add table public.duel_players;
  end if;
end
$$;
