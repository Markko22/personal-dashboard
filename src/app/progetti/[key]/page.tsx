import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { cache } from "react";
import Status from "@/components/Status";
import VisibilityToggle from "@/components/VisibilityToggle";
import { isAdmin } from "@/lib/auth";
import { containerPath, fetchContainers, fetchProject, fetchProjectTimeline } from "@/lib/data";
import {
  CATEGORY_LABELS,
  ROADMAP_STATUS_LABELS,
  formatDaysLive,
  formatItalianDate,
  formatMrrDelta,
  formatMrrValue,
  type AiScores,
} from "@/types/project";

export const dynamic = "force-dynamic";

type Props = { params: { key: string } };

const getProject = cache((key: string) => fetchProject(decodeURIComponent(key), isAdmin()));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = await getProject(params.key);
  return project
    ? { title: `${project.name}, Marco Pontello`, description: project.tagline }
    : { title: "Progetto non trovato" };
}

const SCORE_LABELS: [keyof AiScores, string][] = [
  ["domanda", "Domanda"],
  ["vantaggio", "Vantaggio"],
  ["test_rapido", "Test rapido"],
  ["leggerezza", "Leggerezza"],
  ["convinzione", "Convinzione"],
  ["ricavo_ricorrente", "Ricavo ricorrente"],
];

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="mb-2.5 text-xl font-bold">{title}</h2>
      {children}
    </section>
  );
}

function Facts({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[110px_minmax(0,1fr)] gap-x-3 gap-y-2 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-[var(--muted)]">{label}</dt>
          <dd className="break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function External({ href }: { href: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-[var(--accent)]">
      {href.replace(/^https?:\/\//, "").replace(/\/$/, "")}
    </a>
  );
}

const isUrl = (value: string | null): value is string => /^https?:\/\/\S+$/.test(value ?? "");

export default async function ProjectPage({ params }: Props) {
  const project = await getProject(params.key);
  if (!project) notFound();
  const admin = isAdmin();
  const [containers, timeline] = await Promise.all([
    fetchContainers(),
    fetchProjectTimeline(project.id),
  ]);
  const path = containerPath(project.container_code, containers);
  const scores = project.ai_scores;

  const facts: [string, React.ReactNode][] = [];
  if (isUrl(project.url_site)) facts.push(["Sito", <External key="s" href={project.url_site} />]);
  if (isUrl(project.url_substack)) facts.push(["Substack", <External key="b" href={project.url_substack} />]);
  facts.push(["Ambito", CATEGORY_LABELS[project.category]]);
  if (project.users_count > 0) facts.push(["Utenti", project.users_count]);
  if (project.mrr > 0) {
    facts.push([
      "MRR",
      `${formatMrrValue(project.mrr)}${project.mrr_goal > 0 ? ` su ${formatMrrValue(project.mrr_goal)}` : ""} (${formatMrrDelta(project.mrr, project.mrr_prev).text} sul mese scorso)`,
    ]);
  }
  if (project.total_revenue > 0) facts.push(["Ricavi totali", formatMrrValue(project.total_revenue)]);
  if (project.idea_date) facts.push(["Idea", formatItalianDate(project.idea_date)]);
  if (project.build_start_date) facts.push(["Inizio lavori", formatItalianDate(project.build_start_date)]);
  if (project.launch_date) {
    facts.push(["Lancio", formatItalianDate(project.launch_date)]);
    if (project.status === "live") facts.push(["Live da", formatDaysLive(project.launch_date)]);
  }
  if (project.stack.length > 0) facts.push(["Stack", project.stack.join(", ")]);
  if (project.aliases) facts.push(["Include", project.aliases]);

  const infra: [string, React.ReactNode][] = [];
  if (isUrl(project.url_repo)) infra.push(["Link repo", <External key="r" href={project.url_repo} />]);
  else if (project.url_repo) infra.push(["Percorso", project.url_repo]);
  if (project.infra?.repo) infra.push(["Repo", project.infra.repo]);
  if (project.infra?.database) infra.push(["Database", project.infra.database]);
  if (project.infra?.online) infra.push(["Online", project.infra.online]);
  if (project.infra?.ultima_traccia) infra.push(["Ultima traccia", project.infra.ultima_traccia]);
  if (project.infra?.nota) infra.push(["Nota", project.infra.nota]);

  return (
    <>
      <Link href="/progetti" className="inline-flex min-h-[44px] items-center text-[var(--accent)] hover:underline">
        Tutti i progetti
      </Link>
      <p className="mt-2 text-sm text-[var(--muted-foreground)]">{path.map((c) => c.name).join(" / ")}</p>
      <h1 className="text-[34px] font-bold leading-tight">{project.name}</h1>
      <div className="mb-7 mt-2 flex min-h-[44px] flex-wrap items-center gap-x-5">
        <Status status={project.status} />
        {project.is_top && <b className="text-sm text-[var(--accent)]">Priorità</b>}
        {admin && (
          <VisibilityToggle projectId={project.id} projectName={project.name} isPublic={project.is_public} />
        )}
      </div>

      <div className="grid gap-x-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div>
          <p className="mb-8 max-w-[68ch] text-lg">{project.tagline}</p>
          {project.next_milestone && (
            <section className="mb-8 border-2 border-[var(--accent)] p-4">
              <h2 className="mb-1 font-bold text-[var(--accent)]">Prossimo passo</h2>
              <p>{project.next_milestone}</p>
            </section>
          )}
          {project.how_it_works && <Block title="Come funziona"><p>{project.how_it_works}</p></Block>}
          {project.suggested_test && <Block title="Prova suggerita"><p>{project.suggested_test}</p></Block>}
          {project.public_notes && (
            <Block title="Note"><p className="whitespace-pre-line">{project.public_notes}</p></Block>
          )}
          {project.private_notes && (
            <Block title="Note private"><p className="whitespace-pre-line">{project.private_notes}</p></Block>
          )}
          {project.roadmap.length > 0 && (
            <Block title="Roadmap">
              <ul className="border border-[var(--border)]">
                {project.roadmap.map((item) => (
                  <li key={item.id} className="flex justify-between gap-4 border-b border-[var(--border)] px-3 py-2.5 last:border-b-0">
                    <span>{item.title}</span>
                    <span className="whitespace-nowrap text-sm text-[var(--muted-foreground)]">
                      {ROADMAP_STATUS_LABELS[item.status]}
                    </span>
                  </li>
                ))}
              </ul>
            </Block>
          )}
          {timeline.length > 0 && (
            <Block title="Storia">
              <Facts rows={timeline.map((e) => [formatItalianDate(e.event_date), e.title])} />
            </Block>
          )}
        </div>

        <div>
          <Block title="Scheda"><Facts rows={facts} /></Block>
          {infra.length > 0 && <Block title="Infrastruttura (solo tu)"><Facts rows={infra} /></Block>}
          {scores && (
            <details className="border border-[var(--border)]">
              <summary className="cursor-pointer bg-[var(--card)] px-3.5 py-3 font-bold">
                Stima AI{" "}
                <span className="font-mono text-sm font-normal text-[var(--muted-foreground)]">
                  {scores.totale.toLocaleString("it-IT", { minimumFractionDigits: 2 })} su 5
                </span>
              </summary>
              <dl className="p-3.5 text-sm">
                {SCORE_LABELS.map(([key, label]) => (
                  <div key={key} className="my-2 grid grid-cols-[130px_minmax(0,1fr)_16px] items-center gap-2.5">
                    <dt>{label}</dt>
                    <dd className="col-span-2 grid grid-cols-[minmax(0,1fr)_16px] items-center gap-2.5">
                      <span className="grid grid-cols-5 gap-1" aria-hidden>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <span key={n} className={`h-2 ${n <= scores[key] ? "bg-[var(--accent)]" : "bg-[var(--border)]"}`} />
                        ))}
                      </span>
                      <span className="font-mono text-[var(--muted-foreground)]">{scores[key]}</span>
                    </dd>
                  </div>
                ))}
              </dl>
            </details>
          )}
        </div>
      </div>
    </>
  );
}
