"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  PROJECT_CATEGORIES,
  type AziendaleProject,
  type ProjectCategory,
  type PrivateProject,
} from "@/types/project";
import ProjectDetail from "./ProjectDetail";
import ProjectDetailContent from "./ProjectDetailContent";
import ProjectGrid from "./ProjectGrid";
import Hero from "./Hero";

type ProjectItem = AziendaleProject | PrivateProject;

export type DashboardViewMode = "aziendale" | "private";

type Props = {
  initialProjects: ProjectItem[];
  viewMode: DashboardViewMode;
  headerTitle?: string;
  headerSubtitle?: string;
  showSidebar?: boolean;
  showHeader?: boolean;
  showCategoryBadge?: boolean;
  groupByStatus?: boolean;
  enableCategoryFilter?: boolean;
};

type CategoryFilter = "tutti" | ProjectCategory;

const FILTER_LABELS: Record<CategoryFilter, string> = {
  tutti: "Tutti",
  aziendale: "Aziendali",
  personale: "Personali",
};

function projectCategory(project: ProjectItem): ProjectCategory {
  return "category" in project ? project.category : "aziendale";
}

function useIsMobile(breakpoint = 768) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [breakpoint]);

  return isMobile;
}

export default function DashboardShell({
  initialProjects,
  viewMode,
  headerTitle,
  headerSubtitle,
  showSidebar = viewMode === "private",
  showHeader = true,
  showCategoryBadge = false,
  groupByStatus = false,
  enableCategoryFilter = false,
}: Props) {
  const isMobile = useIsMobile();
  const [allProjects, setAllProjects] = useState(initialProjects);
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("tutti");
  const projects = useMemo(
    () =>
      categoryFilter === "tutti"
        ? allProjects
        : allProjects.filter((p) => projectCategory(p) === categoryFilter),
    [allProjects, categoryFilter]
  );
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(
    initialProjects[0] ?? null
  );
  const [detailOpen, setDetailOpen] = useState(false);

  const handleSelectProject = useCallback((project: ProjectItem) => {
    setSelectedProject(project);
    if (window.matchMedia("(max-width: 767px)").matches) {
      setDetailOpen(true);
    }
  }, []);

  useEffect(() => {
    setAllProjects(initialProjects);
  }, [initialProjects]);

  useEffect(() => {
    if (projects.length === 0) {
      setSelectedProject(null);
      return;
    }
    if (
      !selectedProject ||
      !projects.some((p) => p.id === selectedProject.id)
    ) {
      setSelectedProject(projects[0]);
    }
  }, [projects, selectedProject]);

  useEffect(() => {
    if (!detailOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDetailOpen(false);
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [detailOpen]);

  useEffect(() => {
    if (!isMobile || !detailOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [detailOpen, isMobile]);

  return (
    <div className="flex h-screen flex-row overflow-hidden bg-[var(--background)]">

      <div className="hud-grid min-w-0 flex-1 overflow-y-auto px-4 py-6 md:px-10 md:py-8">
        {showSidebar && <Hero projects={allProjects} />}

        {showHeader && headerTitle && (
          <header className="mb-6 md:mb-8">
            <h2 className="text-lg font-bold tracking-tight text-[var(--foreground)] sm:text-xl md:text-2xl">
              {headerTitle}
              {headerSubtitle && (
                <span className="font-normal text-[var(--muted-foreground)]">
                  {" "}
                  / {headerSubtitle}
                </span>
              )}
            </h2>
          </header>
        )}

        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs tracking-[0.12em] text-[var(--accent-2)]">
              {"// SELEZIONA PROGETTO"}
            </p>
            <h2 className="mt-1.5 text-3xl font-bold">Il roster</h2>
          </div>

          {enableCategoryFilter && (
            <div role="radiogroup" aria-label="Filtra per categoria" className="flex flex-wrap gap-2">
              {(["tutti", ...PROJECT_CATEGORIES] as CategoryFilter[]).map((value) => {
                const active = categoryFilter === value;
                const count =
                  value === "tutti"
                    ? allProjects.length
                    : allProjects.filter((p) => projectCategory(p) === value).length;
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setCategoryFilter(value)}
                    className={`min-h-[44px] border-2 px-4 font-mono text-[13px] font-bold uppercase transition-colors ${
                      active
                        ? "border-[var(--accent)] bg-[var(--accent)] text-[#0b0c17]"
                        : "border-[#343a66] bg-[var(--card)] text-[var(--foreground)] hover:border-[var(--accent)]"
                    }`}
                  >
                    {FILTER_LABELS[value]} · {count}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <ProjectGrid
          projects={projects}
          selectedProjectId={selectedProject?.id ?? null}
          showCategoryBadge={showCategoryBadge}
          groupByStatus={groupByStatus}
          onSelectProject={handleSelectProject}
        />
      </div>

      <div className="hidden h-full w-[340px] shrink-0 flex-col overflow-hidden border-l border-[var(--border)] md:flex">
        <ProjectDetail selectedProject={selectedProject} viewMode={viewMode} />
      </div>

      {detailOpen && selectedProject && (
        <>
          <button
            type="button"
            aria-label="Chiudi dettaglio progetto"
            className="fixed inset-0 z-40 bg-black/60 md:hidden"
            onClick={() => setDetailOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Dettaglio ${selectedProject.name}`}
            className="fixed inset-x-0 bottom-0 z-50 flex max-h-[85vh] flex-col rounded-t-xl border-t border-[var(--border)] bg-[var(--surface)] shadow-2xl md:hidden"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-[var(--border)] px-4 py-3">
              <h3 className="text-[10px] font-medium uppercase tracking-[0.15em] text-[var(--muted)]">
                Dettaglio progetto
              </h3>
              <button
                type="button"
                onClick={() => setDetailOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-md text-[var(--muted-foreground)] transition-colors hover:bg-[var(--card)] hover:text-[var(--foreground)]"
                aria-label="Chiudi"
              >
                <span className="text-xl leading-none">&times;</span>
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              <ProjectDetailContent
                project={selectedProject}
                viewMode={viewMode}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
