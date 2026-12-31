import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import ProjectForm from "@/components/ProjectForm";
import { isAdmin } from "@/lib/auth";
import { containerPath, fetchContainers, fetchProject, fetchProjects, nextToReview } from "@/lib/data";
import { projectHref } from "@/types/project";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Modifica scheda" };

export default async function EditProjectPage({ params }: { params: { key: string } }) {
  if (!isAdmin()) redirect("/accedi");
  const [project, projects, containers] = await Promise.all([
    fetchProject(decodeURIComponent(params.key), true),
    fetchProjects(true),
    fetchContainers(),
  ]);
  if (!project) notFound();

  const reviewed = projects.filter((p) => p.reviewed_at).length;
  const next = nextToReview(projects, project.id);
  const options = containers
    .map((c) => ({ code: c.code, label: containerPath(c.code, containers).map((p) => p.name).join(" / ") }))
    .sort((a, b) => a.label.localeCompare(b.label, "it"));

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-6 text-[var(--accent)]">
        <Link href="/revisione" className="flex min-h-[44px] items-center hover:underline">Revisione</Link>
        <Link href={projectHref(project)} className="flex min-h-[44px] items-center hover:underline">Vedi la scheda</Link>
      </div>
      <h1 className="mt-2 text-[34px] font-bold leading-tight">{project.name}</h1>
      <p className="mb-7 mt-1.5 text-[var(--muted-foreground)]">
        {reviewed} riviste su {projects.length}
        {project.reviewed_at && ". Questa l'hai già rivista."}
      </p>
      <ProjectForm
        key={project.id}
        project={project}
        containers={options}
        skipHref={next ? `${projectHref(next)}/modifica` : null}
      />
    </>
  );
}
