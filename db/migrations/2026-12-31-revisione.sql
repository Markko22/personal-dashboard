-- Review workflow: the owner's own scores and the date each project was last reviewed.
-- One single command, so it also runs in the Vercel query editor (untick Read-only).
alter table projects
  add column if not exists my_scores jsonb,
  add column if not exists reviewed_at timestamptz;
