/**
 * Deterministic Telegram commands: no AI, no external API besides the database.
 * Each command maps onto the same executeTool() used by the (optional) AI assistant,
 * so validation and database logic live in one place.
 */
import { executeTool } from "@/lib/telegram";
import { formatMrrValue, STATUS_LABELS, type ProjectStatus } from "@/types/project";

type ToolResult = Record<string, unknown> | Array<Record<string, unknown>> | null;

/** Telegram messages are sent with parse_mode HTML. */
function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function errorOf(result: unknown): string | null {
  if (result && typeof result === "object" && !Array.isArray(result) && "error" in result) {
    return String((result as { error: unknown }).error);
  }
  return null;
}

async function run(tool: string, input: Record<string, unknown> = {}): Promise<ToolResult> {
  return (await executeTool(tool, input)) as ToolResult;
}

/** Splits "a | b | c" into trimmed parts. */
function pipeParts(text: string): string[] {
  return text.split("|").map((part) => part.trim());
}

export const HELP_TEXT = `<b>Comandi</b>

<b>Progetti</b>
/list - le priorità
/list tutti - tutti i progetti
/list privati - solo quelli privati
/get ID - dettaglio progetto
/add Nome | Tagline | status - nuovo progetto
/update ID campo valore - aggiorna un campo
/pubblico ID - rende il progetto visibile a tutti
/privato ID - lo vedi solo tu
/top ID - aggiunge alle priorità
/notop ID - toglie dalle priorità
/delete ID - elimina (chiede conferma)

Campi: status, revenue, mrr, mrr_goal, mrr_prev, users, milestone, notes (private), public_notes, category, launch_date, idea_date, build_start_date, url_site, url_repo, url_substack
Status: idea, prototype, building, beta, live, paused, unclear, archived
Date: YYYY-MM-DD

<b>Timeline</b>
/timeline ID - eventi del progetto
/event ID tipo YYYY-MM-DD Titolo - aggiunge evento
Tipi: milestone, launch, revenue, users, pivot, other

<b>Roadmap</b>
/roadmap ID - item della roadmap
/todo ID priorità Titolo - aggiunge item (low, medium, high)
/done ID ITEM_ID - segna completato
/doing ID ITEM_ID - segna in corso

<b>Idee</b>
/idea Titolo | Dettaglio - salva un'idea
/ideas - elenco idee

ID è il codice del progetto, per esempio P001. Puoi usare anche parte del nome.`;

const STATUS_ICON: Record<string, string> = {
  live: "🟢",
  beta: "🟡",
  building: "🟠",
  idea: "⚪",
  prototype: "🟣",
  unclear: "❔",
  paused: "🔵",
  archived: "⚫",
};

async function cmdList(args: string): Promise<string> {
  const filter = args.toLowerCase();
  if (!["", "tutti", "privati"].includes(filter)) {
    return "Uso: /list, /list tutti oppure /list privati";
  }
  const result = await run("list_projects");
  const err = errorOf(result);
  if (err) return `Errore: ${esc(err)}`;
  const all = (result as Array<Record<string, unknown>>) ?? [];
  const rows = all.filter((p) =>
    filter === "tutti" ? true : filter === "privati" ? !p.is_public : p.is_top
  );
  if (rows.length === 0) return "Nessun progetto.";
  const lines = rows.map(
    (p) =>
      `${STATUS_ICON[String(p.status)] ?? "•"} <b>${esc(p.name)}</b> <code>${esc(p.id)}</code> ${esc(STATUS_LABELS[p.status as ProjectStatus] ?? p.status)}` +
      (p.is_public ? "" : " · 🔒") +
      (Number(p.mrr) > 0 ? ` · MRR ${esc(formatMrrValue(Number(p.mrr)))}` : "")
  );
  return `<b>${rows.length} ${filter === "tutti" ? "progetti" : filter === "privati" ? "progetti privati" : "priorità"}</b>\n\n${lines.join("\n")}`;
}

async function cmdGet(id: string): Promise<string> {
  if (!id) return "Uso: /get ID";
  const result = await run("get_project", { id_prefix: id });
  const err = errorOf(result);
  if (err) return esc(err);
  const p = result as Record<string, unknown>;
  const status = STATUS_LABELS[p.status as ProjectStatus] ?? p.status;
  const lines = [
    `<b>${esc(p.name)}</b> <code>${esc(p.code ?? String(p.id).slice(0, 8))}</code>`,
    esc(p.tagline),
    "",
    `Status: ${esc(status)} · Categoria: ${esc(p.category)} · ${p.is_public ? "Pubblico" : "Privato"}`,
    `MRR: ${esc(formatMrrValue(Number(p.mrr) || 0))} · Revenue: ${esc(formatMrrValue(Number(p.total_revenue) || 0))} · Utenti: ${esc(p.users_count)}`,
  ];
  if (p.next_milestone) lines.push(`Milestone: ${esc(p.next_milestone)}`);
  if (p.launch_date) lines.push(`Lancio: ${esc(p.launch_date)}`);
  if (p.url_site) lines.push(`Sito: ${esc(p.url_site)}`);
  if (p.private_notes) lines.push(`Note: ${esc(p.private_notes)}`);
  return lines.join("\n");
}

async function cmdAdd(args: string): Promise<string> {
  const [name, tagline, status = "idea"] = pipeParts(args);
  if (!name || !tagline) return "Uso: /add Nome | Tagline | status";
  const result = await run("create_project", { name, tagline, status });
  const err = errorOf(result);
  if (err) return esc(err);
  const r = result as Record<string, unknown>;
  return `✓ Creato <b>${esc(r.name)}</b> <code>${esc(r.id)}</code>`;
}

async function cmdUpdate(args: string): Promise<string> {
  const match = args.match(/^(\S+)\s+(\S+)\s+([\s\S]+)$/);
  if (!match) return "Uso: /update ID campo valore";
  const [, id, field, value] = match;
  const result = await run("update_project", { id_prefix: id, field, value: value.trim() });
  const err = errorOf(result);
  if (err) return esc(err);
  const r = result as Record<string, unknown>;
  return `✓ ${esc(r.project)}: ${esc(r.field)} aggiornato`;
}

async function cmdFlag(id: string, field: "is_public" | "is_top", on: boolean): Promise<string> {
  if (!id) return "Scrivi anche il codice o il nome del progetto, per esempio /privato P001";
  const result = await run("update_project", { id_prefix: id, field, value: on ? "si" : "no" });
  const err = errorOf(result);
  if (err) return esc(err);
  const name = esc((result as Record<string, unknown>).project);
  if (field === "is_public") return `✓ ${name}: ora è ${on ? "pubblico" : "privato"}`;
  return `✓ ${name}: ${on ? "aggiunto alle" : "tolto dalle"} priorità`;
}

async function cmdDelete(args: string): Promise<string> {
  const [id, confirm] = args.split(/\s+/);
  if (!id) return "Uso: /delete ID";
  const confirmed = confirm?.toLowerCase() === "conferma";
  const result = await run("delete_project", { id_prefix: id, confirmed });
  const err = errorOf(result);
  if (err) return esc(err);
  const r = result as Record<string, unknown>;
  if (r.awaiting_confirmation) {
    return `Vuoi eliminare <b>${esc(r.project_name)}</b>? Scrivi:\n<code>/delete ${esc(id)} conferma</code>`;
  }
  return `✓ Eliminato ${esc(r.name)}`;
}

async function cmdTimeline(id: string): Promise<string> {
  if (!id) return "Uso: /timeline ID";
  const result = await run("list_timeline", { id_prefix: id });
  const err = errorOf(result);
  if (err) return esc(err);
  const r = result as { project: string; events: Array<Record<string, unknown>> };
  if (r.events.length === 0) return `${esc(r.project)}: nessun evento.`;
  return `<b>${esc(r.project)}</b>\n\n${r.events
    .map((e) => `${esc(e.event_date)} · ${esc(e.type)} · ${esc(e.title)}`)
    .join("\n")}`;
}

async function cmdEvent(args: string): Promise<string> {
  const match = args.match(/^(\S+)\s+(\S+)\s+(\d{4}-\d{2}-\d{2})\s+([\s\S]+)$/);
  if (!match) return "Uso: /event ID tipo YYYY-MM-DD Titolo";
  const [, id, type, date, title] = match;
  const result = await run("add_timeline_event", { id_prefix: id, type, date, title: title.trim() });
  const err = errorOf(result);
  if (err) return esc(err);
  const r = result as Record<string, unknown>;
  return `✓ Evento aggiunto a ${esc(r.project)}`;
}

async function cmdRoadmap(id: string): Promise<string> {
  if (!id) return "Uso: /roadmap ID";
  const result = await run("list_roadmap", { id_prefix: id });
  const err = errorOf(result);
  if (err) return esc(err);
  const r = result as { project: string; items: Array<Record<string, unknown>> };
  if (r.items.length === 0) return `${esc(r.project)}: roadmap vuota.`;
  const icon: Record<string, string> = { todo: "○", in_progress: "◐", done: "●" };
  return `<b>${esc(r.project)}</b>\n\n${r.items
    .map((i) => `${icon[String(i.status)] ?? "•"} <code>${esc(i.id)}</code> ${esc(i.title)} (${esc(i.priority)})`)
    .join("\n")}`;
}

async function cmdTodo(args: string): Promise<string> {
  const match = args.match(/^(\S+)\s+(low|medium|high)\s+([\s\S]+)$/i);
  if (!match) return "Uso: /todo ID priorità Titolo (priorità: low, medium, high)";
  const [, id, priority, title] = match;
  const result = await run("add_roadmap_item", { id_prefix: id, priority: priority.toLowerCase(), title: title.trim() });
  const err = errorOf(result);
  if (err) return esc(err);
  const r = result as { project: string; item: Record<string, unknown> };
  return `✓ Aggiunto a ${esc(r.project)}: <code>${esc(r.item.id)}</code> ${esc(r.item.title)}`;
}

async function cmdRoadmapStatus(args: string, status: "done" | "in_progress"): Promise<string> {
  const [id, itemId] = args.split(/\s+/);
  if (!id || !itemId) return `Uso: /${status === "done" ? "done" : "doing"} ID ITEM_ID`;
  const result = await run("update_roadmap_item", { id_prefix: id, item_id_prefix: itemId, status });
  const err = errorOf(result);
  if (err) return esc(err);
  const r = result as { project: string; item: Record<string, unknown> };
  return `✓ ${esc(r.project)}: ${esc(r.item.title)} → ${status === "done" ? "completato" : "in corso"}`;
}

async function cmdIdea(args: string): Promise<string> {
  const [title, ...rest] = pipeParts(args);
  if (!title) return "Uso: /idea Titolo | Dettaglio";
  const body = rest.join(" | ") || title;
  const result = await run("save_idea", { title, body, source: "telegram" });
  const err = errorOf(result);
  if (err) return esc(err);
  return `✓ Idea salvata: ${esc(title)}`;
}

async function cmdIdeas(): Promise<string> {
  const result = await run("list_ideas");
  const err = errorOf(result);
  if (err) return esc(err);
  const rows = (result as Array<Record<string, unknown>>) ?? [];
  if (rows.length === 0) return "Nessuna idea salvata.";
  return `<b>${rows.length} idee</b>\n\n${rows
    .slice(0, 30)
    .map((i) => `• ${esc(i.title)} <i>(${esc(String(i.created_at).slice(0, 10))})</i>`)
    .join("\n")}`;
}

/** Returns the reply text for a slash command. */
export async function handleCommand(text: string): Promise<string> {
  const match = text.trim().match(/^\/(\w+)(?:@\w+)?(?:\s+([\s\S]*))?$/);
  if (!match) return HELP_TEXT;
  const command = match[1].toLowerCase();
  const args = (match[2] ?? "").trim();

  switch (command) {
    case "start":
    case "help":
      return HELP_TEXT;
    case "list":
      return cmdList(args);
    case "get":
      return cmdGet(args);
    case "add":
      return cmdAdd(args);
    case "update":
      return cmdUpdate(args);
    case "pubblico":
      return cmdFlag(args, "is_public", true);
    case "privato":
      return cmdFlag(args, "is_public", false);
    case "top":
      return cmdFlag(args, "is_top", true);
    case "notop":
      return cmdFlag(args, "is_top", false);
    case "delete":
      return cmdDelete(args);
    case "timeline":
      return cmdTimeline(args);
    case "event":
      return cmdEvent(args);
    case "roadmap":
      return cmdRoadmap(args);
    case "todo":
      return cmdTodo(args);
    case "done":
      return cmdRoadmapStatus(args, "done");
    case "doing":
      return cmdRoadmapStatus(args, "in_progress");
    case "idea":
      return cmdIdea(args);
    case "ideas":
      return cmdIdeas();
    default:
      return `Comando sconosciuto: /${esc(command)}\n\n${HELP_TEXT}`;
  }
}
