import { PROJECT_SELECT, query, queryOne } from "@/lib/db";
import {
  toProject,
  type ArchivedIdea,
  type Container,
  type Project,
  type ProjectSummary,
  type TimelineEvent,
} from "@/types/project";

/** Visitors only get public projects: the filter runs in the database. */
export async function fetchProjects(isAdmin: boolean): Promise<Project[]> {
  const rows = await query(
    `select ${PROJECT_SELECT} from projects
      where ($1::boolean or is_public)
      order by order_index asc, created_at asc`,
    [isAdmin]
  );
  return rows.map((row) => toProject(row, isAdmin));
}

/** Looks a project up by registry code (P001) or, for bot-created ones, by id. */
export async function fetchProject(
  key: string,
  isAdmin: boolean
): Promise<Project | null> {
  const row = await queryOne(
    `select ${PROJECT_SELECT} from projects
      where (lower(code) = lower($1) or id::text = lower($1))
        and ($2::boolean or is_public)
      limit 1`,
    [key, isAdmin]
  );
  return row ? toProject(row, isAdmin) : null;
}

export async function fetchContainers(): Promise<Container[]> {
  return query<Container>(
    `select code, parent_code, name, description from containers order by sort_index asc`
  );
}

/** Admin only: callers must check isAdmin() first. */
export async function fetchArchivedIdeas(): Promise<ArchivedIdea[]> {
  return query<ArchivedIdea>(
    `select code, name, reason, merged_into, notes from archived_ideas order by sort_index asc`
  );
}

export async function fetchProjectTimeline(
  projectId: string
): Promise<TimelineEvent[]> {
  return query<TimelineEvent>(
    `select id::text, project_id::text, event_date::text, title, description, type,
            created_at::text
       from project_timeline
      where project_id = $1
      order by event_date asc`,
    [projectId]
  );
}

/** Priorities first, then registry order: the order used to review projects. */
export function reviewOrder(projects: Project[]): Project[] {
  return [...projects].sort((a, b) => Number(b.is_top) - Number(a.is_top));
}

/** The next project still to review after the given one, wrapping around. */
export function nextToReview(projects: Project[], currentId: string): Project | null {
  const ordered = reviewOrder(projects);
  const start = ordered.findIndex((p) => p.id === currentId);
  const rest = [...ordered.slice(start + 1), ...ordered.slice(0, Math.max(start, 0))];
  return rest.find((p) => !p.reviewed_at) ?? null;
}

/** Container names from the top level down, e.g. ["Bending Spoons…", "Gare e committenza"]. */
export function containerPath(code: string | null, containers: Container[]): Container[] {
  const path: Container[] = [];
  let current = containers.find((c) => c.code === code);
  while (current && !path.includes(current)) {
    path.unshift(current);
    const parent = current.parent_code;
    current = containers.find((c) => c.code === parent);
  }
  return path;
}

export function toSummary(project: Project, containers: Container[]): ProjectSummary {
  const { id, code, container_code, name, tagline, status, category, users_count, is_top, is_public } =
    project;
  return {
    id, code, container_code, name, tagline, status, category, users_count, is_top, is_public,
    container_name: containerPath(container_code, containers)[0]?.name ?? null,
  };
}
