export const PROJECT_CATEGORIES = ["aziendale", "personale"] as const;
export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export const PROJECT_STATUSES = [
  "idea",
  "building",
  "beta",
  "live",
  "paused",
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

/** Full row — server/admin only. */
export type Project = {
  id: string;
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
  private_notes: string | null;
  category: ProjectCategory;
  roadmap: RoadmapItem[];
  order_index: number;
  created_at: string;
  updated_at: string;
};

/** Full project row for authenticated private view (service role). */
export type PrivateProject = Project;

/** Safe subset from projects_aziendali_safe — no sensitive fields. */
export type AziendaleProject = {
  id: string;
  name: string;
  tagline: string;
  status: ProjectStatus;
  next_milestone: string | null;
  stack: string[];
  url_site: string | null;
  order_index: number;
};

export const AZIENDALE_PROJECT_COLUMNS =
  "id, name, tagline, status, next_milestone, stack, url_site, order_index";

export const PRIVATE_PROJECT_COLUMNS =
  "id, name, tagline, status, next_milestone, mrr, mrr_goal, mrr_prev, total_revenue, launch_date, idea_date, build_start_date, users_count, stack, url_site, url_repo, url_substack, category, roadmap, order_index, created_at, updated_at, private_notes";

export function toAziendaleProject(
  row: Record<string, unknown>
): AziendaleProject {
  return {
    id: row.id as string,
    name: row.name as string,
    tagline: row.tagline as string,
    status: row.status as ProjectStatus,
    next_milestone: (row.next_milestone as string | null) ?? null,
    stack: (row.stack as string[]) ?? [],
    url_site: (row.url_site as string | null) ?? null,
    order_index: (row.order_index as number) ?? 0,
  };
}

export function toPrivateProject(row: Record<string, unknown>): PrivateProject {
  return {
    id: row.id as string,
    name: row.name as string,
    tagline: row.tagline as string,
    status: row.status as ProjectStatus,
    next_milestone: (row.next_milestone as string | null) ?? null,
    mrr: Number(row.mrr) || 0,
    mrr_goal: Number(row.mrr_goal) || 0,
    mrr_prev: Number(row.mrr_prev) || 0,
    total_revenue: Number(row.total_revenue) || 0,
    launch_date: (row.launch_date as string | null) ?? null,
    idea_date: (row.idea_date as string | null) ?? null,
    build_start_date: (row.build_start_date as string | null) ?? null,
    users_count: (row.users_count as number) ?? 0,
    stack: (row.stack as string[]) ?? [],
    url_site: (row.url_site as string | null) ?? null,
    url_repo: (row.url_repo as string | null) ?? null,
    url_substack: (row.url_substack as string | null) ?? null,
    category: normalizeCategory(row.category),
    roadmap: parseRoadmap(row.roadmap),
    order_index: (row.order_index as number) ?? 0,
    created_at: row.created_at as string,
    updated_at: row.updated_at as string,
    private_notes: (row.private_notes as string | null) ?? null,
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
  building: "In corso",
  beta: "Beta",
  live: "Live",
  paused: "In pausa",
  archived: "Archiviato",
};

/** Arcade palette: one solid color per status, used for badges, borders and XP bars. */
export const STATUS_HEX: Record<ProjectStatus, string> = {
  live: "#c6ff3d",
  beta: "#c6ff3d",
  building: "#3ddcff",
  idea: "#ffb547",
  paused: "#9aa0c8",
  archived: "#6b7194",
};

/** XP level out of 5 shown on each card. */
export const STATUS_XP: Record<ProjectStatus, number> = {
  idea: 1,
  paused: 2,
  archived: 2,
  building: 3,
  beta: 4,
  live: 5,
};

export type StatusGroup = {
  id: "live" | "building" | "idea" | "paused";
  title: string;
  statuses: ProjectStatus[];
  color: string;
};

/** Showcase sections, in display order. */
export const STATUS_GROUPS: StatusGroup[] = [
  { id: "live", title: "Live", statuses: ["live", "beta"], color: "#c6ff3d" },
  { id: "building", title: "In costruzione", statuses: ["building"], color: "#3ddcff" },
  { id: "idea", title: "Idee", statuses: ["idea"], color: "#ffb547" },
  { id: "paused", title: "In pausa", statuses: ["paused", "archived"], color: "#9aa0c8" },
];

const eurFormatter = new Intl.NumberFormat("it-IT", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatMrr(mrr: number): string {
  if (mrr <= 0) return "—";
  return eurFormatter.format(mrr);
}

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

export function mrrGoalProgress(mrr: number, mrrGoal: number): number {
  if (mrrGoal <= 0) return 0;
  return Math.min(100, Math.round((mrr / mrrGoal) * 100));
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

export function projectSlug(name: string): string {
  return name.toLowerCase().replace(/\s+/g, "-");
}

export function projectInitials(name: string): string {
  const parts = name.split(/[\s-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

const italianMonthFormatter = new Intl.DateTimeFormat("it-IT", {
  month: "long",
  year: "numeric",
});

export function formatItalianMonth(date: string | null): string {
  if (!date) return "—";
  const parsed = new Date(`${date}T00:00:00`);
  return italianMonthFormatter.format(parsed);
}

export function daysBetweenDates(
  startDate: string,
  endDate: string
): number {
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  const diffMs = end.getTime() - start.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

export function formatDaysSpan(days: number): string {
  return days === 1 ? "1 giorno" : `${days} giorni`;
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

export const TIMELINE_DOT_COLORS: Record<TimelineEventType, string> = {
  milestone: "bg-blue-400",
  launch: "bg-emerald-400",
  revenue: "bg-yellow-400",
  users: "bg-purple-400",
  pivot: "bg-orange-400",
  other: "bg-zinc-400",
};

export const ROADMAP_PRIORITY_COLORS: Record<
  RoadmapItemPriority,
  { bg: string; text: string; border: string }
> = {
  high: {
    bg: "bg-red-500/15",
    text: "text-red-400",
    border: "border-red-500/30",
  },
  medium: {
    bg: "bg-yellow-500/15",
    text: "text-yellow-400",
    border: "border-yellow-500/30",
  },
  low: {
    bg: "bg-zinc-500/15",
    text: "text-zinc-400",
    border: "border-zinc-500/30",
  },
};

export const ROADMAP_STATUS_LABELS: Record<RoadmapItemStatus, string> = {
  in_progress: "In corso",
  todo: "Da fare",
  done: "Completati",
};

export const STATUS_COLORS: Record<
  ProjectStatus,
  { bg: string; text: string; border: string }
> = {
  idea: {
    bg: "bg-zinc-500/15",
    text: "text-zinc-400",
    border: "border-zinc-500/30",
  },
  building: {
    bg: "bg-amber-500/15",
    text: "text-amber-400",
    border: "border-amber-500/30",
  },
  beta: {
    bg: "bg-yellow-500/15",
    text: "text-yellow-400",
    border: "border-yellow-500/30",
  },
  live: {
    bg: "bg-emerald-500/15",
    text: "text-emerald-400",
    border: "border-emerald-500/30",
  },
  paused: {
    bg: "bg-blue-500/15",
    text: "text-blue-400",
    border: "border-blue-500/30",
  },
  archived: {
    bg: "bg-red-500/15",
    text: "text-red-400",
    border: "border-red-500/30",
  },
};

/** Showcase order: shipped work first, then work in progress, then the rest. */
export const STATUS_SORT_ORDER: Record<ProjectStatus, number> = {
  live: 0,
  beta: 1,
  building: 2,
  idea: 3,
  paused: 4,
  archived: 5,
};

/** "oggi", "ieri", "3 giorni fa", "2 mesi fa"... */
export function formatRelativeItalian(isoDate: string | null | undefined): string | null {
  if (!isoDate) return null;
  const then = new Date(isoDate).getTime();
  if (Number.isNaN(then)) return null;
  const days = Math.floor((Date.now() - then) / (1000 * 60 * 60 * 24));
  if (days <= 0) return "oggi";
  if (days === 1) return "ieri";
  if (days < 30) return `${days} giorni fa`;
  const months = Math.floor(days / 30);
  if (months < 12) return months === 1 ? "1 mese fa" : `${months} mesi fa`;
  const years = Math.floor(months / 12);
  return years === 1 ? "1 anno fa" : `${years} anni fa`;
}
