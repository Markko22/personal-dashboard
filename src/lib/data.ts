import { PROJECT_SELECT, query } from "@/lib/db";
import {
  toAziendaleProject,
  toPrivateProject,
  type AziendaleProject,
  type PrivateProject,
  type ProjectCategory,
  type TimelineEvent,
} from "@/types/project";

/** Public view: only safe columns, never mrr, users or private notes. */
export async function fetchAziendaliProjects(): Promise<AziendaleProject[]> {
  const rows = await query(
    `select id::text, name, tagline, status, next_milestone, stack, url_site, order_index
       from projects_aziendali_safe
      order by order_index asc`
  );
  return rows.map(toAziendaleProject);
}

export async function fetchAllProjects(): Promise<PrivateProject[]> {
  const rows = await query(
    `select ${PROJECT_SELECT} from projects order by order_index asc`
  );
  return rows.map(toPrivateProject);
}

export async function fetchProjectsByCategory(
  category: ProjectCategory
): Promise<PrivateProject[]> {
  const rows = await query(
    `select ${PROJECT_SELECT} from projects where category = $1 order by order_index asc`,
    [category]
  );
  return rows.map(toPrivateProject);
}

export async function fetchPersonaliProjects(): Promise<PrivateProject[]> {
  return fetchProjectsByCategory("personale");
}

export async function fetchProjectTimeline(
  projectId: string
): Promise<TimelineEvent[]> {
  return query<TimelineEvent>(
    `select id::text, project_id::text, event_date::text, title, description, type,
            created_at::text
       from project_timeline
      where project_id = $1
      order by event_date desc`,
    [projectId]
  );
}
