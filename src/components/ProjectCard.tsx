"use client";

import {
  CATEGORY_LABELS,
  formatRelativeItalian,
  type AziendaleProject,
  type PrivateProject,
  type ProjectCategory,
} from "@/types/project";
import ProjectLogo from "./ProjectLogo";
import StatusBadge from "./StatusBadge";

type ProjectItem = AziendaleProject | PrivateProject;

function getCategory(project: ProjectItem): ProjectCategory | null {
  return "category" in project ? project.category : null;
}

function getUpdatedAt(project: ProjectItem): string | null {
  return "updated_at" in project ? project.updated_at : null;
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
  const dimmed = project.status === "archived" || project.status === "paused";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`group flex min-h-[168px] w-full flex-col rounded-xl border bg-[var(--card)] p-4 text-left transition-colors duration-200 hover:border-[var(--border-hover)] hover:bg-[var(--card-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] ${
        selected ? "border-[var(--accent)]" : "border-[var(--border)]"
      } ${dimmed ? "opacity-70 hover:opacity-100" : ""}`}
    >
      <div className="flex items-start justify-between gap-3">
        <ProjectLogo name={project.name} variant="card" />
        <StatusBadge status={project.status} />
      </div>

      <div className="mt-4 min-w-0">
        <h2 className="truncate text-base font-semibold leading-tight text-[var(--foreground)]">
          {project.name}
        </h2>
        <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-[var(--muted-foreground)]">
          {project.tagline}
        </p>
      </div>

      <div className="mt-auto flex items-center gap-2 pt-4 text-[11px] text-[var(--muted)]">
        {showCategoryBadge && category && <span>{CATEGORY_LABELS[category]}</span>}
        {showCategoryBadge && category && updated && <span aria-hidden>·</span>}
        {updated && <span>aggiornato {updated}</span>}
      </div>
    </button>
  );
}
