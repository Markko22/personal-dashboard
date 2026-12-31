import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import Status from "@/components/Status";
import { reopenReview } from "@/app/actions";
import { isAdmin } from "@/lib/auth";
import { fetchProjects, reviewOrder } from "@/lib/data";
import { formatTotal, weightedTotal } from "@/lib/scores";
import { projectHref, type Project } from "@/types/project";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Revisione" };

function missing(project: Project): string {
  const gaps = [
    !project.how_it_works && "come funziona",
    !project.next_milestone && "prossimo passo",
    !project.suggested_test && "prova",
  ].filter(Boolean);
  return gaps.length > 0 ? `Manca: ${gaps.join(", ")}` : "";
}

function Rows({ projects }: { projects: Project[] }) {
  return (
    <ul className="border border-[var(--border)]">
      {projects.map((p) => {
        const total = p.my_scores && weightedTotal(p.my_scores);
        return (
          <li key={p.id} className="flex items-center border-b border-[var(--border)] last:border-b-0 hover:bg-[var(--card)]">
            <Link
              href={`${projectHref(p)}/modifica`}
              className="grid min-h-[44px] min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-3 py-3 md:grid-cols-[minmax(0,1fr)_130px_90px]"
            >
              <span>
                {p.name}
                <span className="block text-sm text-[var(--muted-foreground)]">{missing(p)}</span>
              </span>
              <Status status={p.status} />
              <span className="hidden font-mono text-sm md:block">{total ? formatTotal(total) : ""}</span>
            </Link>
            {p.reviewed_at && (
              <form action={reopenReview.bind(null, p.id)}>
                <button type="submit" aria-label={`Riapri ${p.name}`} className="min-h-[44px] px-3 text-sm underline underline-offset-4">
                  Riapri
                </button>
              </form>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default async function ReviewPage() {
  if (!isAdmin()) redirect("/accedi");
  const projects = reviewOrder(await fetchProjects(true));
  const todo = projects.filter((p) => !p.reviewed_at);
  const done = projects.filter((p) => p.reviewed_at);
  const sections = [
    { title: "Priorità da rivedere", items: todo.filter((p) => p.is_top) },
    { title: "Altri da rivedere", items: todo.filter((p) => !p.is_top) },
    { title: "Già riviste", items: done },
  ].filter((s) => s.items.length > 0);

  return (
    <>
      <h1 className="text-[34px] font-bold leading-tight">Revisione</h1>
      <p className="mb-4 mt-1.5 text-[var(--muted-foreground)]">
        {done.length} schede riviste su {projects.length}. Si parte dalle priorità.
      </p>
      <div className="mb-6 h-2 max-w-xl bg-[var(--border)]" aria-hidden>
        <div className="h-full bg-[var(--accent)]" style={{ width: `${(done.length / Math.max(projects.length, 1)) * 100}%` }} />
      </div>
      {todo[0] && (
        <Link
          href={`${projectHref(todo[0])}/modifica`}
          className="inline-flex min-h-[44px] items-center bg-[var(--accent)] px-4 font-bold text-[#0b0c17]"
        >
          {done.length > 0 ? "Riprendi" : "Inizia"} da {todo[0].name}
        </Link>
      )}
      {sections.map(({ title, items }) => (
        <section key={title} className="mt-9">
          <h2 className="mb-3.5 flex items-baseline gap-2.5 text-xl font-bold">
            {title}
            <span className="font-mono text-sm font-normal text-[var(--muted-foreground)]">{items.length}</span>
          </h2>
          <Rows projects={items} />
        </section>
      ))}
    </>
  );
}
