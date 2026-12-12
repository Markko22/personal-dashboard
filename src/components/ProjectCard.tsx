"use client";

import {
  CATEGORY_LABELS,
  STATUS_HEX,
  STATUS_XP,
  formatRelativeItalian,
  projectInitials,
  type AziendaleProject,
  type PrivateProject,
  type ProjectCategory,
} from "@/types/project";
import StatusBadge from "./StatusBadge";

type ProjectItem = AziendaleProject | PrivateProject;

function getCategory(project: ProjectItem): ProjectCategory | null {
  return "category" in project ? project.category : null;
}

function getUpdatedAt(project: ProjectItem): string | null {
  return "updated_at" in project ? project.updated_at : null;
}

function getUsers(project: ProjectItem): number {
  return "users_count" in project ? Number(project.users_count) || 0 : 0;
}

type Props = {
  project: ProjectItem;
  selected?: boolean;
  showCategoryBadge?: boolean;
  onClick: () => void;
};

export default function ProjectCard({
  project,
  selected = false,
  showCategoryBadge = false,
  onClick,
}: Props) {
  const category = getCategory(project);
  const updated = formatRelativeItalian(getUpdatedAt(project));
  const users = getUsers(project);
  const color = STATUS_HEX[project.status];
  const xp = STATUS_XP[project.status];
  const dimmed = project.status === "archived" || project.status === "paused";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`group flex min-h-[196px] w-full flex-col gap-3.5 border bg-[var(--card)] p-5 text-left transition duration-150 hover:-translate-y-[3px] hover:border-[var(--border-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] ${
        selected ? "border-[var(--accent)] shadow-[4px_4px_0_#c6ff3d]" : "border-[var(--border)]"
      } ${dimmed ? "opacity-75 hover:opacity-100" : ""}`}
    >
      <div className="flex w-full items-center justify-between gap-3">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center border-2 bg-[var(--background)] text-base font-bold"
          style={{ borderColor: color, color }}
          aria-hidden
        >
          {projectInitials(project.name)}
        </div>
        <StatusBadge status={project.status} />
      </div>

      <div className="min-w-0 flex-1">
        <h2 className="truncate text-xl font-bold leading-tight">{project.name}</h2>
        <p className="mt-1.5 line-clamp-2 text-sm leading-snug text-[var(--muted-foreground)]">
          {project.tagline}
        </p>
      </div>

      <div className="w-full">
        <div className="grid grid-cols-5 gap-1" aria-label={`Livello ${xp} su 5`}>
          {[0, 1, 2, 3, 4].map((i) => (
            <span
              key={i}
              className="h-1.5"
              style={{ backgroundColor: i < xp ? color : "var(--border)" }}
            />
          ))}
        </div>
        <div className="mt-2 flex justify-between gap-2 font-mono text-[11px] uppercase text-[var(--muted-foreground)]">
          <span>{showCategoryBadge && category ? CATEGORY_LABELS[category] : ""}</span>
          <span>{users > 0 ? `${users} utenti` : updated ? `agg. ${updated}` : ""}</span>
        </div>
      </div>
    </button>
  );
}
