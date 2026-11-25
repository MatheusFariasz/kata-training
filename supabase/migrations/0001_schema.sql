-- Kata · tabelas (specs/001-kata-mvp/data-model.md e contracts/database.md)
-- Campos comuns: id gerado no aparelho, user_id com padrão auth.uid(), updated_at pelo servidor,
-- deleted_at para apagar sem perder a sincronização.

create type public.theme_mode as enum ('system', 'light', 'dark');
create type public.treino_color as enum ('anil', 'vermelhao', 'pinheiro', 'ocre', 'ameixa', 'sumi');
create type public.session_status as enum ('in_progress', 'done');
create type public.energy_level as enum ('cansado', 'normal', 'disposto');
create type public.record_kind as enum ('none', 'planned', 'surprise');
create type public.alarm_status as enum ('pending', 'sent', 'canceled');

-- profiles: o dono é o próprio id (data-model.md › profiles)
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  body_weight_kg numeric(5, 1) check (body_weight_kg between 20 and 400),
  rest_s int not null default 90 check (rest_s between 15 and 600 and rest_s % 15 = 0),
  rest_warm_s int not null default 45 check (rest_warm_s between 0 and 300 and rest_warm_s % 15 = 0),
  vibration boolean not null default true,
  sound boolean not null default true,
  quotes boolean not null default true,
  theme public.theme_mode not null default 'system',
  tips_seen text[] not null default '{}',
  today_pick jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.fichas (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  started_on date not null default current_date,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.treinos (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  ficha_id uuid not null references public.fichas (id) on delete cascade,
  position int not null check (position between 0 and 5),
  name text not null check (char_length(name) between 1 and 40),
  color public.treino_color not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.custom_exercises (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  muscles text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.ficha_exercises (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  treino_id uuid not null references public.treinos (id) on delete cascade,
  exercise_ref text not null check (exercise_ref ~ '^(lib:[a-z0-9-]+|custom:[0-9a-f-]{36})$'),
  name text not null check (char_length(name) between 1 and 60),
  position int not null check (position >= 0),
  sets int not null check (sets between 1 and 10),
  rep_min int not null check (rep_min between 1 and 50),
  rep_max int not null check (rep_max between 1 and 50),
  load_step numeric(3, 1) not null default 2.5 check (load_step in (1, 2, 2.5, 5, 10)),
  note text check (note is null or char_length(note) <= 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (rep_min <= rep_max)
);

-- sessions: letra, nome e cor são cópias do dia (o histórico não muda se o treino mudar)
create table public.sessions (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  ficha_id uuid not null,
  treino_id uuid not null,
  letter text not null check (letter ~ '^[A-F]$'),
  treino_name text not null,
  color public.treino_color not null,
  ficha_size int not null check (ficha_size between 1 and 6),
  status public.session_status not null default 'in_progress',
  started_at timestamptz not null,
  finished_at timestamptz,
  local_date date not null,
  complete boolean not null default false,
  counts_in_queue boolean not null default true,
  effort int check (effort between 1 and 5),
  energy public.energy_level,
  pain text[] check (pain is null or pain <@ array['ombro', 'cotovelo', 'lombar', 'joelho', 'outra']),
  note text check (note is null or char_length(note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.set_logs (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  session_id uuid not null references public.sessions (id) on delete cascade,
  ficha_exercise_id uuid not null,
  exercise_ref text not null,
  exercise_name text not null,
  position int not null check (position >= 0),
  weight_kg numeric(6, 2) not null check (weight_kg >= 0),
  reps int not null check (reps >= 1),
  is_warmup boolean not null default false,
  record_kind public.record_kind not null default 'none',
  logged_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.push_subscriptions (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.rest_alarms (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subscription_id uuid not null references public.push_subscriptions (id) on delete cascade,
  fire_at timestamptz not null,
  status public.alarm_status not null default 'pending',
  exercise_name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
