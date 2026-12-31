import { parseScores, type Scores } from "@/lib/scores";

export const PROJECT_CATEGORIES = ["aziendale", "personale"] as const;
export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export const PROJECT_STATUSES = [
  "idea",
  "prototype",
  "building",
  "beta",
  "live",
  "paused",
  "unclear",
  "archived",
] as const;

export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const TIMELINE_EVENT_TYPES = [
  "milestone",
  "launch",
  "revenue",
  "users",
  "pivot",
  "other",
] as const;

export type TimelineEventType = (typeof TIMELINE_EVENT_TYPES)[number];

export type TimelineEvent = {
  id: string;
  project_id: string;
  event_date: string;
  title: string;
  description: string | null;
  type: TimelineEventType;
  created_at: string;
};

export const ROADMAP_ITEM_STATUSES = ["todo", "in_progress", "done"] as const;
export type RoadmapItemStatus = (typeof ROADMAP_ITEM_STATUSES)[number];

export const ROADMAP_ITEM_PRIORITIES = ["low", "medium", "high"] as const;
export type RoadmapItemPriority = (typeof ROADMAP_ITEM_PRIORITIES)[number];

export type RoadmapItem = {
  id: string;
  title: string;
  status: RoadmapItemStatus;
  priority: RoadmapItemPriority;
};

export type AiScores = {
  domanda: number;
  vantaggio: number;
  test_rapido: number;
  leggerezza: number;
  convinzione: number;
  ricavo_ricorrente: number;
  totale: number;
};

export type ProjectInfra = {
  repo?: string;
  database?: string;
  online?: string;
  ultima_traccia?: string;
  nota?: string;
};

export type Project = {
  id: string;
  code: string | null;
  container_code: string | null;
  name: string;
  tagline: string;
  status: ProjectStatus;
  next_milestone: string | null;
  mrr: number;
  mrr_goal: number;
  mrr_prev: number;
  total_revenue: number;
  launch_date: string | null;
  idea_date: string | null;
  build_start_date: string | null;
  users_count: number;
  stack: string[];
  url_site: string | null;
  url_repo: string | null;
  url_substack: string | null;
  category: ProjectCategory;
  roadmap: RoadmapItem[];
  order_index: number;
  is_top: boolean;
  is_public: boolean;
  how_it_works: string | null;
  aliases: string | null;
  public_notes: string | null;
  suggested_test: string | null;
  /** Hidden from visitors once the owner has voted. */
  ai_scores: AiScores | null;
  /** Admin only: always null for visitors. */
  my_scores: Scores | null;
  /** Admin only: always null for visitors. */
  reviewed_at: string | null;
  /** Admin only: always null for visitors. */
  private_notes: string | null;
  /** Admin only: always null for visitors. */
  infra: ProjectInfra | null;
  created_at: string;
  updated_at: string;
};

/** What cards and lists need. Everything here may reach the browser. */
export type ProjectSummary = Pick<
  Project,
  | "id"
  | "code"
  | "container_code"
  | "name"
  | "tagline"
  | "status"
  | "category"
  | "users_count"
  | "is_top"
  | "is_public"
> & { container_name: string | null };

export type Container = {
  code: string;
  parent_code: string | null;
  name: string;
  description: string | null;
};

export type ArchivedIdea = {
  code: string;
  name: string;
  reason: string;
  merged_into: string | null;
  notes: string | null;
};

/** The main product: always first and highlighted. */
export const MAIN_PROJECT_CODE = "P001";

export function projectHref(project: Pick<Project, "id" | "code">): string {
  return `/progetti/${(project.code ?? project.id).toLowerCase()}`;
}

/** Maps a DB row, dropping admin-only fields for visitors. */
export function toProject(row: Record<string, unknown>, isAdmin: boolean): Project {
  const text = (key: string) => (row[key] as string | null) ?? null;
  const myScores = parseScores(row.my_scores);
  return {
    id: row.id as string,
    code: text("code"),
    container_code: text("container_code"),
    name: row.name as string,
    tagline: row.tagline as string,
    status: row.status as ProjectStatus,
    next_milestone: text("next_milestone"),
    mrr: Number(row.mrr) || 0,
    mrr_goal: Number(row.mrr_goal) || 0,
    mrr_prev: Number(row.mrr_prev) || 0,
    total_revenue: Number(row.total_revenue) || 0,
    launch_date: text("launch_date"),
    idea_date: text("idea_date"),
    build_start_date: text("build_start_date"),
    users_count: Number(row.users_count) || 0,
    stack: (row.stack as string[]) ?? [],
    url_site: text("url_site"),
    url_repo: isAdmin ? text("url_repo") : null,
    url_substack: text("url_substack"),
    category: normalizeCategory(row.category),
    roadmap: parseRoadmap(row.roadmap),
    order_index: Number(row.order_index) || 0,
    is_top: row.is_top === true,
    is_public: row.is_public === true,
    how_it_works: text("how_it_works"),
    aliases: text("aliases"),
    public_notes: text("public_notes"),
    suggested_test: text("suggested_test"),
    ai_scores: isAdmin || !myScores ? ((row.ai_scores as AiScores | null) ?? null) : null,
    my_scores: isAdmin ? myScores : null,
    reviewed_at: isAdmin ? text("reviewed_at") : null,
    private_notes: isAdmin ? text("private_notes") : null,
    infra: isAdmin ? ((row.infra as ProjectInfra | null) ?? null) : null,
    created_at: row.created_at as string,
    updated_at: row.updated_at as string,
  };
}

export function normalizeCategory(value: unknown): ProjectCategory {
  return value === "aziendale" ? "aziendale" : "personale";
}

export const CATEGORY_LABELS: Record<ProjectCategory, string> = {
  aziendale: "Aziendale",
  personale: "Personale",
};

export const STATUS_LABELS: Record<ProjectStatus, string> = {
  idea: "Idea",
  prototype: "Prototipo",
  building: "In corso",
  beta: "Beta",
  live: "Live",
  paused: "In pausa",
  unclear: "Da chiarire",
  archived: "Archiviato",
};

/** Arcade palette: one solid color per status, used for badges, borders and XP bars. */
export const STATUS_HEX: Record<ProjectStatus, string> = {
  live: "#c6ff3d",
  beta: "#c6ff3d",
  building: "#3ddcff",
  prototype: "#a498ff",
  idea: "#ffb547",
  paused: "#9aa0c8",
  unclear: "#e6a6ff",
  archived: "#8088ad",
};

/** XP level out of 5 shown on each card. */
export const STATUS_XP: Record<ProjectStatus, number> = {
  idea: 1,
  unclear: 1,
  paused: 2,
  archived: 2,
  building: 3,
  prototype: 4,
  beta: 4,
  live: 5,
};

export type StatusGroup = { title: string; statuses: ProjectStatus[]; color: string };

/** Sections of the home page, in display order. */
export const STATUS_GROUPS: StatusGroup[] = [
  { title: "Live", statuses: ["live", "beta"], color: STATUS_HEX.live },
  { title: "In corso", statuses: ["building"], color: STATUS_HEX.building },
  { title: "Prototipi", statuses: ["prototype"], color: STATUS_HEX.prototype },
  { title: "Idee", statuses: ["idea"], color: STATUS_HEX.idea },
  { title: "In pausa", statuses: ["paused"], color: STATUS_HEX.paused },
  { title: "Da chiarire", statuses: ["unclear"], color: STATUS_HEX.unclear },
  { title: "Archiviati", statuses: ["archived"], color: STATUS_HEX.archived },
];

const eurFormatter = new Intl.NumberFormat("it-IT", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatMrrValue(mrr: number): string {
  return eurFormatter.format(mrr);
}

export function formatMrrDelta(mrr: number, mrrPrev: number): {
  text: string;
  tone: "positive" | "negative" | "neutral";
} {
  const delta = Math.round((mrr - mrrPrev) * 100) / 100;
  if (delta === 0) {
    return { text: eurFormatter.format(0), tone: "neutral" };
  }
  const sign = delta > 0 ? "+" : "";
  return {
    text: `${sign}${eurFormatter.format(delta)}`,
    tone: delta > 0 ? "positive" : "negative",
  };
}

export function daysSinceLaunch(launchDate: string | null): number | null {
  if (!launchDate) return null;
  const launch = new Date(`${launchDate}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffMs = today.getTime() - launch.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

export function formatDaysLive(launchDate: string | null): string {
  const days = daysSinceLaunch(launchDate);
  if (days === null) return "—";
  return days === 1 ? "1 giorno" : `${days} giorni`;
}

export function projectInitials(name: string): string {
  const parts = name
    .replace(/[()+.,/&]/g, "")
    .split(/[\s-]+/)
    .filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function parseRoadmap(input: unknown): RoadmapItem[] {
  if (input == null) {
    return [];
  }

  let data: unknown[];

  if (Array.isArray(input)) {
    data = input;
  } else if (typeof input === "string") {
    try {
      const parsed: unknown = JSON.parse(input);
      if (!Array.isArray(parsed)) return [];
      data = parsed;
    } catch {
      return [];
    }
  } else {
    return [];
  }

  return data
    .filter(
      (item): item is Record<string, unknown> =>
        typeof item === "object" && item !== null
    )
    .map((item) => ({
      id: String(item.id ?? ""),
      title: String(item.title ?? ""),
      status: ROADMAP_ITEM_STATUSES.includes(item.status as RoadmapItemStatus)
        ? (item.status as RoadmapItemStatus)
        : "todo",
      priority: ROADMAP_ITEM_PRIORITIES.includes(
        item.priority as RoadmapItemPriority
      )
        ? (item.priority as RoadmapItemPriority)
        : "medium",
    }))
    .filter((item) => item.id && item.title);
}

const italianDateFormatter = new Intl.DateTimeFormat("it-IT", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function formatItalianDate(date: string | null): string {
  if (!date) return "—";
  return italianDateFormatter.format(new Date(`${date}T00:00:00`));
}

export const ROADMAP_STATUS_LABELS: Record<RoadmapItemStatus, string> = {
  in_progress: "In corso",
  todo: "Da fare",
  done: "Completati",
};
