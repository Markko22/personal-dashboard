"use client";

import type { AziendaleProject, PrivateProject } from "@/types/project";
import type { DashboardViewMode } from "./DashboardShell";
import ProjectDetailContent from "./ProjectDetailContent";

type ProjectItem = AziendaleProject | PrivateProject;

type Props = {
  selectedProject: ProjectItem | null;
  viewMode: DashboardViewMode;
};

export default function ProjectDetail({ selectedProject, viewMode }: Props) {
  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--surface)] p-3">
      <div className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--card)] p-5">
        <h3 className="border-b border-[var(--border)] pb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
          Dettaglio
        </h3>
        <div className="mt-3">
          {selectedProject ? (
            <ProjectDetailContent project={selectedProject} viewMode={viewMode} />
          ) : (
            <p className="text-sm text-[var(--muted)]">Seleziona un progetto</p>
          )}
        </div>
      </div>
    </div>
  );
}
