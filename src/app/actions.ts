"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isAdmin, signIn, signOut } from "@/lib/auth";
import { fetchProjects, nextToReview } from "@/lib/data";
import { query } from "@/lib/db";
import { parseProjectForm } from "@/lib/project-form";
import { projectHref } from "@/types/project";

export type LoginState = { error: string | null };

export async function login(_state: LoginState, form: FormData): Promise<LoginState> {
  if (!signIn(String(form.get("password") ?? ""))) {
    // Slows down password guessing.
    await new Promise((resolve) => setTimeout(resolve, 800));
    return { error: "Password non corretta." };
  }
  redirect("/");
}

export async function logout(): Promise<void> {
  signOut();
  redirect("/");
}

export async function setVisibility(
  projectId: string,
  isPublic: boolean
): Promise<{ ok: boolean }> {
  if (!isAdmin()) return { ok: false };
  try {
    const rows = await query(
      `update projects set is_public = $1 where id::text = $2 returning id`,
      [isPublic === true, String(projectId)]
    );
    revalidatePath("/", "layout");
    return { ok: rows.length === 1 };
  } catch (error) {
    console.error("Failed to update visibility:", error);
    return { ok: false };
  }
}

export type SaveState = { error: string | null; savedAt: number | null };

export async function saveProject(
  projectId: string,
  _state: SaveState,
  form: FormData
): Promise<SaveState> {
  if (!isAdmin()) return { error: "Sessione scaduta: accedi di nuovo in un'altra scheda, poi salva.", savedAt: null };

  const parsed = parseProjectForm(form);
  if ("error" in parsed) return { error: parsed.error, savedAt: null };

  // Column names come from parseProjectForm, never from the request.
  const { infra, ...values } = parsed.values;
  const columns = Object.keys(values);
  const reviewed = form.get("intent") === "next";
  let next: string | null = null;
  try {
    const rows = await query(
      `update projects set
         ${columns.map((column, i) => `${column} = $${i + 3}`).join(", ")},
         infra = nullif(jsonb_strip_nulls(coalesce(infra, '{}'::jsonb) || $2::jsonb), '{}'::jsonb)
         ${reviewed ? ", reviewed_at = now()" : ""}
       where id::text = $1 returning id`,
      [projectId, JSON.stringify(infra), ...Object.values(values)]
    );
    if (rows.length !== 1) return { error: "Progetto non trovato: forse è stato eliminato.", savedAt: null };
    if (reviewed) {
      const project = nextToReview(await fetchProjects(true), projectId);
      next = project ? `${projectHref(project)}/modifica` : "/revisione";
    }
  } catch (error) {
    console.error("Failed to save project:", error);
    const missingColumn = (error as { code?: string }).code === "42703" || /column .* does not exist/.test(String(error));
    return {
      error: missingColumn
        ? "Manca un passaggio sul database: esegui db/migrations/2026-12-31-revisione.sql, poi salva di nuovo."
        : "Non salvato per un errore del database. Riprova: i testi sono ancora qui.",
      savedAt: null,
    };
  }
  revalidatePath("/", "layout");
  if (next) redirect(next);
  return { error: null, savedAt: Date.now() };
}

export async function reopenReview(projectId: string): Promise<void> {
  if (!isAdmin()) return;
  await query(`update projects set reviewed_at = null where id::text = $1`, [String(projectId)]);
  revalidatePath("/", "layout");
}
