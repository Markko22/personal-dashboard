import { SCORE_KEYS, parseScores } from "@/lib/scores";
import { PROJECT_CATEGORIES, PROJECT_STATUSES } from "@/types/project";

const TEXT_FIELDS = [
  "how_it_works", "suggested_test", "next_milestone", "public_notes", "private_notes", "aliases", "url_repo",
] as const;
const URL_FIELDS = { url_site: "Sito", url_substack: "Substack" } as const;
const DATE_FIELDS = { idea_date: "Data idea", build_start_date: "Inizio lavori", launch_date: "Lancio" } as const;
const MONEY_FIELDS = {
  mrr: "MRR", mrr_prev: "MRR del mese scorso", mrr_goal: "Obiettivo MRR", total_revenue: "Ricavi totali",
} as const;
const INFRA_FIELDS = ["repo", "database", "online", "nota"] as const;

type Values = Record<string, unknown> & { infra: Record<string, string | null> };

/** Validates the edit form. Returned keys are trusted column names. */
export function parseProjectForm(form: FormData): { values: Values } | { error: string } {
  // Browsers send line breaks as CRLF.
  const text = (name: string) =>
    String(form.get(name) ?? "").replace(/\r\n/g, "\n").trim() || null;
  const values: Values = { infra: {} };

  values.name = text("name");
  values.tagline = text("tagline");
  if (!values.name) return { error: "Il nome non può essere vuoto." };
  if (!values.tagline) return { error: "La descrizione breve non può essere vuota." };

  const status = text("status");
  if (!PROJECT_STATUSES.some((s) => s === status)) return { error: "Stato non valido." };
  values.status = status;
  const category = text("category");
  if (!PROJECT_CATEGORIES.some((c) => c === category)) return { error: "Ambito non valido." };
  values.category = category;
  values.container_code = text("container_code");
  values.is_top = form.get("is_top") === "on";
  values.is_public = form.get("is_public") === "on";

  for (const name of TEXT_FIELDS) values[name] = text(name);

  for (const [name, label] of Object.entries(URL_FIELDS)) {
    const value = text(name);
    if (value && !/^https?:\/\/\S+$/.test(value)) {
      return { error: `${label}: l'indirizzo deve iniziare con https://` };
    }
    values[name] = value;
  }
  for (const [name, label] of Object.entries(DATE_FIELDS)) {
    const value = text(name);
    if (value && (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value)))) {
      return { error: `${label}: data non valida.` };
    }
    values[name] = value;
  }
  for (const [name, label] of Object.entries(MONEY_FIELDS)) {
    const value = Number((text(name) ?? "0").replace(",", "."));
    if (!(value >= 0 && value < 1e8)) return { error: `${label}: scrivi un numero, per esempio 12,50.` };
    values[name] = value;
  }
  const users = Number(text("users_count") ?? "0");
  if (!Number.isInteger(users) || users < 0 || users > 2e9) return { error: "Utenti: scrivi un numero intero." };
  values.users_count = users;
  values.stack = (text("stack") ?? "").split(",").map((s) => s.trim()).filter(Boolean);

  const scores = parseScores(Object.fromEntries(SCORE_KEYS.map((key) => [key, form.get(`score_${key}`)])));
  values.my_scores = scores ? JSON.stringify(scores) : null;

  for (const name of INFRA_FIELDS) values.infra[name] = text(`infra_${name}`);
  return { values };
}
