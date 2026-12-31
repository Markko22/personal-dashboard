"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { saveProject } from "@/app/actions";
import { parseScores } from "@/lib/scores";
import {
  CATEGORY_LABELS,
  PROJECT_CATEGORIES,
  PROJECT_STATUSES,
  STATUS_LABELS,
  type Project,
} from "@/types/project";
import ScoreInput from "./ScoreInput";

type Props = {
  project: Project;
  containers: { code: string; label: string }[];
  /** Where "Salta" goes, or null when nothing else is left to review. */
  skipHref: string | null;
};

const INPUT = "w-full border border-[#343a66] bg-[var(--card)] px-3 min-h-[44px]";

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="mb-5 block">
      <span className="mb-1.5 block text-sm font-bold">
        {label}
        {hint && <span className="font-normal text-[var(--muted-foreground)]"> {hint}</span>}
      </span>
      {children}
    </label>
  );
}

function Area({ name, value, rows = 3 }: { name: string; value: string | null; rows?: number }) {
  // Tall enough to read the whole text without scrolling inside the box.
  const lines = (value ?? "").split("\n").reduce((n, line) => n + Math.ceil((line.length + 1) / 75), 0);
  return (
    <textarea
      name={name}
      defaultValue={value ?? ""}
      rows={Math.min(14, Math.max(rows, lines + 1))}
      className={`${INPUT} py-2.5 leading-relaxed`}
    />
  );
}

function Check({ name, label, checked }: { name: string; label: string; checked: boolean }) {
  return (
    <label className="flex min-h-[44px] items-center gap-3">
      <input type="checkbox" name={name} defaultChecked={checked} className="h-5 w-5 accent-[#c6ff3d]" />
      {label}
    </label>
  );
}

function Buttons({ skipHref, saved }: { skipHref: string | null; saved: boolean }) {
  const { pending } = useFormStatus();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="submit"
        name="intent"
        value="next"
        disabled={pending}
        className="min-h-[44px] bg-[var(--accent)] px-4 font-bold text-[#0b0c17] disabled:opacity-60"
      >
        {pending ? "Salvataggio" : skipHref ? "Rivista, vai alla prossima" : "Rivista, ho finito"}
      </button>
      <button
        type="submit"
        name="intent"
        value="save"
        disabled={pending}
        className="min-h-[44px] border border-[#343a66] bg-[var(--card)] px-4 disabled:opacity-60"
      >
        Salva e resta qui
      </button>
      {skipHref && (
        <Link href={skipHref} className="flex min-h-[44px] items-center px-2 text-[var(--muted-foreground)] underline underline-offset-4">
          Salta
        </Link>
      )}
      <span role="status" className="text-sm text-[var(--accent)]">{saved && !pending ? "Salvato" : ""}</span>
    </div>
  );
}

export default function ProjectForm({ project, containers, skipHref }: Props) {
  const [state, action] = useFormState(saveProject.bind(null, project.id), { error: null, savedAt: null });
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (state.savedAt) setDirty(false);
  }, [state.savedAt]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const infra = project.infra ?? {};
  const money = (value: number) => (value ? String(value).replace(".", ",") : "");

  return (
    <form action={action} onChange={() => setDirty(true)}>
      {/* Enter in a text field triggers the first submit button: make it the harmless one. */}
      <button type="submit" name="intent" value="save" className="hidden" tabIndex={-1} aria-hidden />
      <div className="grid gap-x-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div>
          <Field label="Nome">
            <input name="name" defaultValue={project.name} required className={INPUT} />
          </Field>
          <Field label="Descrizione breve" hint="(è il testo della card)">
            <Area name="tagline" value={project.tagline} rows={2} />
          </Field>
          <Field label="Come funziona"><Area name="how_it_works" value={project.how_it_works} /></Field>
          <Field label="Prossimo passo" hint="(una sola azione, con una data se c'è)">
            <Area name="next_milestone" value={project.next_milestone} rows={2} />
          </Field>
          <Field label="Prova suggerita"><Area name="suggested_test" value={project.suggested_test} /></Field>
          <Field label="Note" hint={project.is_public ? "(visibili a tutti)" : ""}>
            <Area name="public_notes" value={project.public_notes} />
          </Field>
          <Field label="Note private" hint="(solo tu)"><Area name="private_notes" value={project.private_notes} /></Field>
        </div>

        <div>
          <Field label="Stato">
            <select name="status" defaultValue={project.status} className={INPUT}>
              {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
            </select>
          </Field>
          <div className="mb-5">
            <Check name="is_top" label="Priorità" checked={project.is_top} />
            <Check name="is_public" label="Pubblico" checked={project.is_public} />
          </div>
          <Field label="Contenitore">
            <select name="container_code" defaultValue={project.container_code ?? ""} className={INPUT}>
              <option value="">Senza contenitore</option>
              {containers.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
            </select>
          </Field>
          <Field label="Ambito">
            <select name="category" defaultValue={project.category} className={INPUT}>
              {PROJECT_CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
            </select>
          </Field>

          <section className="mb-5">
            <h2 className="mb-1 text-xl font-bold">Voti tuoi</h2>
            <ScoreInput
              initial={project.my_scores}
              ai={parseScores(project.ai_scores)}
              onChange={() => setDirty(true)}
            />
          </section>

          <details className="mb-4 border border-[var(--border)]">
            <summary className="cursor-pointer bg-[var(--card)] px-3.5 py-3 font-bold">Numeri, date e link</summary>
            <div className="p-3.5">
              <div className="grid grid-cols-2 gap-x-3">
                <Field label="Utenti"><input name="users_count" inputMode="numeric" defaultValue={project.users_count || ""} className={INPUT} /></Field>
                <Field label="Ricavi totali"><input name="total_revenue" inputMode="decimal" defaultValue={money(project.total_revenue)} className={INPUT} /></Field>
                <Field label="MRR"><input name="mrr" inputMode="decimal" defaultValue={money(project.mrr)} className={INPUT} /></Field>
                <Field label="MRR mese scorso"><input name="mrr_prev" inputMode="decimal" defaultValue={money(project.mrr_prev)} className={INPUT} /></Field>
              </div>
              <Field label="Obiettivo MRR"><input name="mrr_goal" inputMode="decimal" defaultValue={money(project.mrr_goal)} className={INPUT} /></Field>
              <Field label="Data idea"><input type="date" name="idea_date" defaultValue={project.idea_date ?? ""} className={INPUT} /></Field>
              <Field label="Inizio lavori"><input type="date" name="build_start_date" defaultValue={project.build_start_date ?? ""} className={INPUT} /></Field>
              <Field label="Lancio"><input type="date" name="launch_date" defaultValue={project.launch_date ?? ""} className={INPUT} /></Field>
              <Field label="Sito"><input name="url_site" inputMode="url" placeholder="https://" defaultValue={project.url_site ?? ""} className={INPUT} /></Field>
              <Field label="Substack"><input name="url_substack" inputMode="url" placeholder="https://" defaultValue={project.url_substack ?? ""} className={INPUT} /></Field>
              <Field label="Stack" hint="(separato da virgole)"><input name="stack" defaultValue={project.stack.join(", ")} className={INPUT} /></Field>
              <Field label="Include" hint="(altri nomi)"><Area name="aliases" value={project.aliases} rows={2} /></Field>
            </div>
          </details>

          <details className="mb-4 border border-[var(--border)]">
            <summary className="cursor-pointer bg-[var(--card)] px-3.5 py-3 font-bold">Infrastruttura (solo tu)</summary>
            <div className="p-3.5">
              <Field label="Link o percorso repo"><input name="url_repo" defaultValue={project.url_repo ?? ""} className={INPUT} /></Field>
              <Field label="Repo"><Area name="infra_repo" value={infra.repo ?? null} rows={2} /></Field>
              <Field label="Database"><Area name="infra_database" value={infra.database ?? null} rows={2} /></Field>
              <Field label="Online"><Area name="infra_online" value={infra.online ?? null} rows={2} /></Field>
              <Field label="Nota riservata"><Area name="infra_nota" value={infra.nota ?? null} rows={2} /></Field>
            </div>
          </details>
        </div>
      </div>

      <div className="sticky bottom-0 -mx-4 border-t border-[var(--border)] bg-[var(--background)] px-4 py-3 md:mx-0 md:px-0">
        {state.error && <p role="alert" className="mb-2 text-[#ff9a7a]">{state.error}</p>}
        <Buttons skipHref={skipHref} saved={Boolean(state.savedAt) && !dirty} />
      </div>
    </form>
  );
}
