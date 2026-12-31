import { neon } from "@neondatabase/serverless";

/**
 * Server-only Neon Postgres client.
 * Never import this file from a "use client" component: DATABASE_URL must stay on the server.
 * Vercel's Neon integration injects DATABASE_URL (and POSTGRES_URL as an alias).
 */
function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
  if (!url) throw new Error("Missing DATABASE_URL");
  return url;
}

let client: ReturnType<typeof neon> | null = null;

function getClient() {
  if (!client) client = neon(getDatabaseUrl());
  return client;
}

/** Runs a parameterized query ($1, $2, ...) and returns the rows. */
export async function query<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  const rows = await getClient().query(text, params);
  return rows as T[];
}

/** Like query(), but returns the first row or null. */
export async function queryOne<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = []
): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

/**
 * Column list for projects with dates cast to text, so the app keeps
 * receiving "YYYY-MM-DD" / ISO strings exactly as it did with Supabase.
 * my_scores and reviewed_at go through to_jsonb so that pages keep working
 * if the review migration has not been run yet.
 */
export const PROJECT_SELECT = `
  id::text, code, container_code, name, tagline, status, next_milestone,
  mrr, mrr_goal, mrr_prev, total_revenue,
  launch_date::text, idea_date::text, build_start_date::text,
  users_count, stack, url_site, url_repo, url_substack,
  category, roadmap, order_index,
  is_top, is_public, how_it_works, aliases, public_notes, suggested_test, ai_scores, infra,
  to_char(created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"+00:00"') as created_at,
  to_char(updated_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"+00:00"') as updated_at,
  private_notes,
  to_jsonb(projects)->'my_scores' as my_scores,
  to_jsonb(projects)->>'reviewed_at' as reviewed_at
`;
