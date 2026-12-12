"use client";

import {
  STATUS_GROUPS,
  STATUS_SORT_ORDER,
  type AziendaleProject,
  type PrivateProject,
} from "@/types/project";
import ProjectCard from "./ProjectCard";

type ProjectItem = AziendaleProject | PrivateProject;

type Props = {
  projects: ProjectItem[];
  selectedProjectId: string | null;
  onSelectProject: (project: ProjectItem) => void;
  showCategoryBadge?: boolean;
  groupByStatus?: boolean;
};

function sortByOrder(projects: ProjectItem[]) {
  return [...projects].sort(
    (a, b) =>
      STATUS_SORT_ORDER[a.status] - STATUS_SORT_ORDER[b.status] ||
      a.order_index - b.order_index
  );
}

function Grid({
  items,
  selectedProjectId,
  showCategoryBadge,
  onSelectProject,
}: {
  items: ProjectItem[];
  selectedProjectId: string | null;
  showCategoryBadge: boolean;
  onSelectProject: (project: ProjectItem) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-[repeat(auto-fill,minmax(260px,1fr))]">
      {items.map((project) => (
        <ProjectCard
          key={project.id}
          project={project}
          selected={selectedProjectId === project.id}
          showCategoryBadge={showCategoryBadge}
          onClick={() => onSelectProject(project)}
        />
      ))}
    </div>
  );
}

export default function ProjectGrid({
  projects,
  selectedProjectId,
  onSelectProject,
  showCategoryBadge = false,
  groupByStatus = false,
}: Props) {
  if (projects.length === 0) {
    return (
      <p className="py-16 text-center font-mono text-sm text-[var(--muted)]">
        Nessun progetto ancora.
      </p>
    );
  }

  if (!groupByStatus) {
    return (
      <Grid
        items={sortByOrder(projects)}
        selectedProjectId={selectedProjectId}
        showCategoryBadge={showCategoryBadge}
        onSelectProject={onSelectProject}
      />
    );
  }

  return (
    <div className="space-y-10">
      {STATUS_GROUPS.map((group) => {
        const items = sortByOrder(
          projects.filter((p) => group.statuses.includes(p.status))
        );
        if (items.length === 0) return null;

        return (
          <section key={group.id} aria-labelledby={`group-${group.id}`}>
            <h3
              id={`group-${group.id}`}
              className="mb-4 flex items-center gap-2.5 font-mono text-xs font-bold uppercase tracking-[0.14em]"
            >
              <span
                className="h-2 w-2"
                style={{ backgroundColor: group.color, boxShadow: `0 0 10px ${group.color}` }}
                aria-hidden
              />
              {group.title}
              <span className="font-normal text-[var(--muted-foreground)]">{items.length}</span>
            </h3>
            <Grid
              items={items}
              selectedProjectId={selectedProjectId}
              showCategoryBadge={showCategoryBadge}
              onSelectProject={onSelectProject}
            />
          </section>
        );
      })}
    </div>
  );
}
