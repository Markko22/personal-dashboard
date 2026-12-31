-- Project registry: containers, priorities, per-project visibility, closed ideas.
-- Schema only. This repository is public: project data must never be committed here.

create table if not exists containers (
  code text primary key,
  parent_code text references containers(code) on delete cascade,
  name text not null,
  description text,
  sort_index integer not null default 0
);

create table if not exists archived_ideas (
  code text primary key,
  name text not null,
  reason text not null,
  merged_into text,
  notes text,
  sort_index integer not null default 0
);

alter table projects drop constraint if exists projects_tagline_check;
alter table projects drop constraint if exists projects_status_check;
alter table projects add constraint projects_status_check
  check (status in ('idea', 'prototype', 'building', 'beta', 'live', 'paused', 'unclear', 'archived'));

alter table projects
  add column if not exists code text unique,
  add column if not exists container_code text references containers(code) on delete set null,
  add column if not exists is_top boolean not null default false,
  add column if not exists is_public boolean not null default true,
  add column if not exists how_it_works text,
  add column if not exists aliases text,
  add column if not exists public_notes text,
  add column if not exists suggested_test text,
  add column if not exists ai_scores jsonb,
  add column if not exists infra jsonb;

-- Replaced by the is_public filter in src/lib/data.ts.
drop view if exists projects_aziendali_safe;
