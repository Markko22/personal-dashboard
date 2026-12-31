import CardGrid from "@/components/CardGrid";
import Hero from "@/components/Hero";
import { isAdmin } from "@/lib/auth";
import { fetchContainers, fetchProjects, toSummary } from "@/lib/data";
import { MAIN_PROJECT_CODE, STATUS_GROUPS } from "@/types/project";

export const dynamic = "force-dynamic";

export default async function Home() {
  const admin = isAdmin();
  const [projects, containers] = await Promise.all([fetchProjects(admin), fetchContainers()]);
  const top = projects
    .filter((p) => p.is_top)
    .sort((a, b) => Number(b.code === MAIN_PROJECT_CODE) - Number(a.code === MAIN_PROJECT_CODE))
    .map((p) => toSummary(p, containers));

  return (
    <>
      <Hero
        stats={[
          { label: "Progetti", value: projects.length },
          { label: "Priorità", value: top.length },
          { label: "Live", value: projects.filter((p) => p.status === "live" || p.status === "beta").length },
          { label: "In corso", value: projects.filter((p) => p.status === "building").length },
        ]}
      />
      <h2 className="text-[28px] font-bold">Le mie priorità</h2>
      {STATUS_GROUPS.map((group) => {
        const items = top.filter((p) => group.statuses.includes(p.status));
        if (items.length === 0) return null;
        return (
          <section key={group.title} className="mt-8">
            <h3 className="mb-3.5 flex items-baseline gap-2.5 text-xl font-bold" style={{ color: group.color }}>
              {group.title}
              <span className="font-mono text-sm font-normal text-[var(--muted-foreground)]">{items.length}</span>
            </h3>
            <CardGrid projects={items} isAdmin={admin} />
          </section>
        );
      })}
    </>
  );
}
