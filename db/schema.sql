-- Personal Dashboard: Neon Postgres schema
-- Run once in the Neon SQL Editor (or psql) on an empty database.
-- Access control lives in the app: the database is only reachable server-side via DATABASE_URL.

create extension if not exists pgcrypto;

create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  tagline text not null check (char_length(tagline) <= 80),
  status text not null check (status in ('idea', 'building', 'beta', 'live', 'paused', 'archived')),
  next_milestone text,
  mrr numeric(10, 2) not null default 0,
  mrr_goal numeric(10, 2) not null default 0,
  mrr_prev numeric(10, 2) not null default 0,
  total_revenue numeric(10, 2) not null default 0,
  launch_date date,
  idea_date date,
  build_start_date date,
  users_count integer not null default 0,
  stack text[] not null default '{}',
  url_site text,
  url_repo text,
  url_substack text,
  private_notes text,
  category text not null default 'personale' check (category in ('aziendale', 'personale')),
  roadmap jsonb not null default '[]',
  order_index integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists projects_updated_at on projects;
create trigger projects_updated_at
  before update on projects
  for each row execute function set_updated_at();

create table if not exists project_timeline (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  event_date date not null,
  title text not null,
  description text,
  type text not null check (type in ('milestone', 'launch', 'revenue', 'users', 'pivot', 'other')),
  created_at timestamptz not null default now()
);

create table if not exists ideas (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null default '',
  source text,
  status text not null default 'bozza',
  project_id uuid references projects(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Telegram bot conversation / wizard state (serverless-safe)
create table if not exists telegram_sessions (
  chat_id bigint primary key,
  step text not null,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

-- Public view: the only thing the public /aziendali page reads.
create or replace view projects_aziendali_safe as
select id, name, tagline, status, next_milestone, stack, url_site, order_index
from projects
where category = 'aziendale';
