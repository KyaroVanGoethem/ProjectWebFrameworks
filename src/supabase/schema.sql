-- Voer dit uit in de Supabase SQL Editor voor een lege database.
-- Seed/vernieuw F1-data met een server-side service_role key; zet die key nooit in de app.
-- Persoonlijke voorkeuren en profielfoto's blijven lokaal in AsyncStorage.

create table circuits (
  id text primary key,
  name text not null,
  country text not null,
  city text,
  length_km numeric,
  laps integer,
  image_url text,
  lap_record text,
  first_participation_year integer,
  corners integer,
  fastest_lap_driver_id text,
  fastest_lap_team_id text,
  fastest_lap_year integer
);

create table teams (
  id text primary key,
  name text not null,
  nationality text,
  first_appearance integer,
  constructors_championships integer,
  drivers_championships integer
);

create table drivers (
  id text primary key,
  name text not null,
  surname text,
  nationality text,
  birthday date,
  number integer,
  short_name text,
  image_url text,
  team_id text references teams(id),
  team text
);

create table races (
  id text primary key,
  season integer not null default 2026,
  round integer not null,
  name text not null,
  date date,
  laps integer,
  circuit_id text not null references circuits(id),
  winner_driver_id text references drivers(id),
  winner_team_id text references teams(id),
  unique (season, round)
);

create table sessions (
  id uuid primary key default gen_random_uuid(),
  race_id text not null references races(id) on delete cascade,
  type text not null check (
    type in (
      'FP1',
      'FP2',
      'FP3',
      'Qualifying',
      'SprintQualifying',
      'SprintRace',
      'Race'
    )
  ),
  starts_at timestamptz not null,
  unique (race_id, type)
);

create table driver_standings (
  season integer not null default 2026,
  position integer not null,
  driver_id text not null references drivers(id),
  driver_name text not null,
  team text not null,
  team_id text references teams(id),
  points numeric not null default 0,
  wins integer not null default 0,
  primary key (season, position),
  unique (season, driver_id)
);

create table team_standings (
  season integer not null default 2026,
  position integer not null,
  team text not null,
  team_id text references teams(id),
  points numeric not null default 0,
  wins integer not null default 0,
  primary key (season, position),
  unique (season, team_id)
);

create table predictions (
  id uuid primary key default gen_random_uuid(),
  race_id text not null references races(id),
  driver_id text not null references drivers(id),
  user_id uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  unique (race_id, user_id)
);

alter table circuits enable row level security;
alter table teams enable row level security;
alter table drivers enable row level security;
alter table races enable row level security;
alter table sessions enable row level security;
alter table driver_standings enable row level security;
alter table team_standings enable row level security;
alter table predictions enable row level security;

create policy "read circuits" on circuits for select using (true);
create policy "read teams" on teams for select using (true);
create policy "read drivers" on drivers for select using (true);
create policy "read races" on races for select using (true);
create policy "read sessions" on sessions for select using (true);
create policy "read driver standings" on driver_standings for select using (true);
create policy "read team standings" on team_standings for select using (true);

create policy "read predictions" on predictions for select using (true);
create policy "insert own prediction" on predictions
  for insert to authenticated
  with check (user_id = auth.uid());
create policy "update own prediction" on predictions
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

grant select, insert, update on table public.predictions to authenticated;