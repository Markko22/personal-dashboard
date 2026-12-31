"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  CATEGORY_LABELS,
  PROJECT_CATEGORIES,
  PROJECT_STATUSES,
  STATUS_LABELS,
  projectHref,
  type Container,
  type ProjectSummary,
} from "@/types/project";
import CardGrid from "./CardGrid";
import Status from "./Status";

type Item = ProjectSummary & { search: string };
type Props = { projects: Item[]; containers: Container[]; isAdmin: boolean };

const FIELD = "min-h-[44px] border border-[#343a66] bg-[var(--card)] px-3";

function List({ projects }: { projects: ProjectSummary[] }) {
  return (
    <ul className="border border-[var(--border)]">
      {projects.map((p) => (
        <li key={p.id} className="border-b border-[var(--border)] last:border-b-0">
          <Link
            href={projectHref(p)}
            className="grid min-h-[44px] grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-3 py-3 hover:bg-[var(--card)] md:grid-cols-[minmax(0,1fr)_130px_150px]"
          >
            <span>
              {p.name}
              <span className="block text-sm text-[var(--muted-foreground)]">{p.tagline}</span>
            </span>
            <Status status={p.status} />
            <span className="hidden text-sm text-[var(--muted-foreground)] md:block">
              {[p.is_top && "Priorità", !p.is_public && "Privato"].filter(Boolean).join(", ")}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function ProjectBrowser({ projects, containers, isAdmin }: Props) {
  const [text, setText] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [visibility, setVisibility] = useState("");
  const [topOnly, setTopOnly] = useState(false);
  const [list, setList] = useState(false);

  const visible = useMemo(() => {
    const needle = text.trim().toLowerCase();
    return projects.filter(
      (p) =>
        (!needle || p.search.includes(needle)) &&
        (!status || p.status === status) &&
        (!category || p.category === category) &&
        (!visibility || p.is_public === (visibility === "public")) &&
        (!topOnly || p.is_top)
    );
  }, [projects, text, status, category, visibility, topOnly]);

  const render = (items: ProjectSummary[]) =>
    list ? <List projects={items} /> : <CardGrid projects={items} isAdmin={isAdmin} showTop />;

  const known = new Set(containers.map((c) => c.code));
  const loose = visible.filter((p) => !p.container_code || !known.has(p.container_code));
  const sections = containers
    .filter((c) => !c.parent_code)
    .map((container) => {
      const own = visible.filter((p) => p.container_code === container.code);
      const groups = containers
        .filter((c) => c.parent_code === container.code)
        .map((group) => ({ group, items: visible.filter((p) => p.container_code === group.code) }))
        .filter(({ items }) => items.length > 0);
      return {
        container,
        own,
        groups,
        count: own.length + groups.reduce((sum, g) => sum + g.items.length, 0),
      };
    })
    .filter((section) => section.count > 0);

  const chip = (active: boolean) =>
    `min-h-[44px] border px-3 ${
      active
        ? "border-[var(--accent)] bg-[var(--accent)] font-bold text-[#0b0c17]"
        : "border-[#343a66] bg-[var(--card)]"
    }`;

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        <input
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label="Cerca"
          placeholder="Cerca per nome, alias o nota"
          className={`${FIELD} min-w-0 flex-[1_1_220px] placeholder:text-[var(--muted)]`}
        />
        <select aria-label="Stato" value={status} onChange={(e) => setStatus(e.target.value)} className={FIELD}>
          <option value="">Tutti gli stati</option>
          {PROJECT_STATUSES.filter((s) => projects.some((p) => p.status === s)).map((s) => (
            <option key={s} value={s}>{STATUS_LABELS[s]}</option>
          ))}
        </select>
        <select aria-label="Ambito" value={category} onChange={(e) => setCategory(e.target.value)} className={FIELD}>
          <option value="">Personali e aziendali</option>
          {PROJECT_CATEGORIES.map((c) => (
            <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>
          ))}
        </select>
        {isAdmin && (
          <select aria-label="Visibilità" value={visibility} onChange={(e) => setVisibility(e.target.value)} className={FIELD}>
            <option value="">Pubblici e privati</option>
            <option value="public">Pubblici</option>
            <option value="private">Privati</option>
          </select>
        )}
        <button type="button" aria-pressed={topOnly} onClick={() => setTopOnly(!topOnly)} className={chip(topOnly)}>
          Priorità
        </button>
        <button type="button" aria-pressed={list} onClick={() => setList(!list)} className={chip(list)}>
          Vista lista
        </button>
      </div>

      {visible.length === 0 && (
        <p className="py-10 text-[var(--muted-foreground)]">Nessun progetto con questi filtri.</p>
      )}

      {sections.map(({ container, own, groups, count }) => (
        <section key={container.code} className="mt-9">
          <h2 className="mb-3.5 flex items-baseline gap-2.5 text-xl font-bold">
            {container.name}
            <span className="font-mono text-sm font-normal text-[var(--muted-foreground)]">{count}</span>
          </h2>
          {own.length > 0 && render(own)}
          {groups.map(({ group, items }) => (
            <div key={group.code}>
              <h3 className="mb-2.5 mt-5 font-bold text-[#a498ff]">{group.name}</h3>
              {render(items)}
            </div>
          ))}
        </section>
      ))}

      {loose.length > 0 && (
        <section className="mt-9">
          <h2 className="mb-3.5 text-xl font-bold">Senza contenitore</h2>
          {render(loose)}
        </section>
      )}
    </>
  );
}
