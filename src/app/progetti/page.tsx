import type { Metadata } from "next";
import ProjectBrowser from "@/components/ProjectBrowser";
import { isAdmin } from "@/lib/auth";
import { fetchContainers, fetchProjects, toSummary } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Tutti i progetti, Marco Pontello" };

export default async function ProjectsPage() {
  const admin = isAdmin();
  const [projects, containers] = await Promise.all([fetchProjects(admin), fetchContainers()]);
  const items = projects.map((p) => ({
    ...toSummary(p, containers),
    search: [p.name, p.tagline, p.aliases, p.public_notes, p.private_notes]
      .filter(Boolean)
      .join(" ")
      .toLowerCase(),
  }));
  const hidden = projects.filter((p) => !p.is_public).length;

  return (
    <>
      <h1 className="text-[34px] font-bold leading-tight">Tutti i progetti</h1>
      <p className="mb-6 mt-1.5 text-[var(--muted-foreground)]">
        {projects.length} progetti e idee
        {admin && (hidden === 0 ? ", tutti pubblici." : `, di cui ${hidden} privati.`)}
      </p>
      <ProjectBrowser projects={items} containers={containers} isAdmin={admin} />
    </>
  );
}
