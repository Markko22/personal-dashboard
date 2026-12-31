import { revalidatePath } from "next/cache";
import { PROJECT_SELECT, query, queryOne } from "@/lib/db";
import {
  PROJECT_STATUSES,
  ROADMAP_ITEM_PRIORITIES,
  TIMELINE_EVENT_TYPES,
  normalizeCategory,
  parseRoadmap,
  type Project,
  type ProjectCategory,
  type ProjectStatus,
  type RoadmapItem,
  type RoadmapItemPriority,
  type RoadmapItemStatus,
  type TimelineEventType,
} from "@/types/project";

const TELEGRAM_API = "https://api.telegram.org";

type WizardData = {
  name?: string;
  tagline?: string;
  status?: ProjectStatus;
  project_id?: string;
  category?: ProjectCategory;
};

type TelegramSession = {
  chat_id: number;
  step: string;
  data: WizardData;
};

type ConversationMessage = {
  role: "user" | "assistant";
  content: string;
};

const SYSTEM_PROMPT = `Sei l'assistente personale di Marco, solopreneur italiano che gestisce più side project.
Hai accesso al suo dashboard progetti tramite tool e puoi leggere e aggiornare dati in tempo reale.

I tuoi compiti:
- Rispondere a domande libere sui progetti ("come va OpFanta?", "qual è il MRR totale?")
- Aggiornare campi quando Marco te lo chiede ("setta il revenue di OpFanta a 49 euro")
- Salvare idee veloci quando Marco ti lancia uno spunto
- Aggiungere eventi timeline o roadmap item
- Creare o eliminare progetti

Regole:
- Rispondi SEMPRE in italiano
- Sii conciso e diretto, sei su Telegram (no markdown eccessivo, no asterischi)
- Se Marco dice "idea: [testo]" o "spunto: [testo]" o "ho visto su Instagram che...", usa save_idea
- Per eliminare un progetto, chiedi SEMPRE conferma prima di chiamare delete_project
- NON chiamare MAI delete_project come cleanup, rollback o correzione di un'altra operazione (es. dopo create_project fallito o duplicato). delete_project va usato SOLO quando Marco chiede esplicitamente di eliminare un progetto e ha confermato esplicitamente
- Se non capisci a quale progetto si riferisce, chiedi con una domanda corta
- Date in formato italiano (es. "1 luglio 2026") convertile in YYYY-MM-DD prima di passarle ai tool
- Se Marco chiede "cosa puoi fare?" descrivi le capacità in linguaggio naturale, non lista comandi
- Per cambiare categoria usa update_project con field category (aziendale | personale) oppure il comando /update [id] category [aziendale|personale]
- IMPORTANTE: per qualsiasi operazione di scrittura (crea, aggiorna, elimina) devi SEMPRE chiamare il tool appropriato prima di rispondere. Non puoi mai dire "Fatto!" o "Ho creato/aggiornato" senza aver ricevuto una risposta di successo dal tool. Se il tool restituisce un errore, comunicalo esplicitamente.
`;

const TOOLS = [
  {
    name: "list_projects",
    description:
      "Restituisce tutti i progetti con id, nome, status, MRR, utenti",
    input_schema: { type: "object", properties: {} },
  },
  {
    name: "get_project",
    description: "Dettaglio completo di un singolo progetto",
    input_schema: {
      type: "object",
      properties: {
        id_prefix: {
          type: "string",
          description: "Prime 4-8 lettere dell'id UUID",
        },
      },
      required: ["id_prefix"],
    },
  },
  {
    name: "update_project",
    description:
      "Aggiorna un campo di un progetto. field può essere: status, revenue, mrr, mrr_goal, mrr_prev, launch_date, idea_date, build_start_date, users_count, next_milestone, private_notes, public_notes, public, top, category, url_site, url_repo, url_substack",
    input_schema: {
      type: "object",
      properties: {
        id_prefix: { type: "string" },
        field: { type: "string" },
        value: {
          type: "string",
          description: "Il valore come stringa — sarà parsato internamente",
        },
      },
      required: ["id_prefix", "field", "value"],
    },
  },
  {
    name: "create_project",
    description:
      "Crea un nuovo progetto. Se la creazione fallisce o crea un duplicato, NON usare delete_project per fare rollback.",
    input_schema: {
      type: "object",
      properties: {
        name: { type: "string" },
        tagline: { type: "string", description: "Max 300 caratteri" },
        status: {
          type: "string",
          description: "idea | prototype | building | beta | live | paused | unclear | dead",
        },
        url_site: { type: "string", description: "Opzionale" },
      },
      required: ["name", "tagline", "status"],
    },
  },
  {
    name: "delete_project",
    description:
      "Elimina un progetto. Richiede confirmed: true che deve essere passato SOLO dopo che l'utente ha scritto esplicitamente 'sì', 'confermo' o simili nella chat. Non passare confirmed: true senza conferma testuale dell'utente.",
    input_schema: {
      type: "object",
      properties: {
        id_prefix: { type: "string" },
        confirmed: {
          type: "boolean",
          description:
            "Deve essere true SOLO se l'utente ha confermato esplicitamente nella chat corrente",
        },
      },
      required: ["id_prefix", "confirmed"],
    },
  },
  {
    name: "save_idea",
    description: "Salva un'idea o spunto veloce nella tabella ideas",
    input_schema: {
      type: "object",
      properties: {
        title: { type: "string" },
        body: { type: "string", description: "Testo o dettaglio dell'idea" },
        source: {
          type: "string",
          description: "Opzionale: instagram, x, manuale, etc.",
        },
        project_id_prefix: {
          type: "string",
          description: "Opzionale: collega a un progetto esistente",
        },
      },
      required: ["title", "body"],
    },
  },
  {
    name: "list_ideas",
    description: "Legge le idee salvate",
    input_schema: {
      type: "object",
      properties: {
        status: {
          type: "string",
          description:
            "Opzionale: bozza | sviluppata | scartata. Se omesso mostra tutte.",
        },
      },
    },
  },
  {
    name: "add_timeline_event",
    description: "Aggiunge un evento alla timeline di un progetto",
    input_schema: {
      type: "object",
      properties: {
        id_prefix: { type: "string" },
        type: {
          type: "string",
          description: "Uno dei tipi validi (es. launch, milestone, update)",
        },
        date: { type: "string", description: "YYYY-MM-DD" },
        title: { type: "string" },
      },
      required: ["id_prefix", "type", "date", "title"],
    },
  },
  {
    name: "list_timeline",
    description: "Lista eventi timeline di un progetto",
    input_schema: {
      type: "object",
      properties: {
        id_prefix: { type: "string" },
      },
      required: ["id_prefix"],
    },
  },
  {
    name: "add_roadmap_item",
    description: "Aggiunge un item alla roadmap di un progetto",
    input_schema: {
      type: "object",
      properties: {
        id_prefix: { type: "string" },
        priority: { type: "string", description: "high | medium | low" },
        title: { type: "string" },
      },
      required: ["id_prefix", "priority", "title"],
    },
  },
  {
    name: "update_roadmap_item",
    description: "Cambia lo status di un item roadmap",
    input_schema: {
      type: "object",
      properties: {
        id_prefix: { type: "string", description: "ID del progetto" },
        item_id_prefix: {
          type: "string",
          description: "ID parziale dell'item roadmap",
        },
        status: { type: "string", description: "todo | in_progress | done" },
      },
      required: ["id_prefix", "item_id_prefix", "status"],
    },
  },
  {
    name: "list_roadmap",
    description: "Lista roadmap di un progetto",
    input_schema: {
      type: "object",
      properties: {
        id_prefix: { type: "string" },
      },
      required: ["id_prefix"],
    },
  },
];

/** Telegram rejects messages over 4096 characters: split on line breaks, where no HTML tag is open. */
export function splitMessage(text: string, limit = 3900): string[] {
  const parts: string[] = [];
  let current = "";
  for (const line of text.split("\n")) {
    if (current && current.length + line.length + 1 > limit) {
      parts.push(current);
      current = line;
    } else {
      current = current ? `${current}\n${line}` : line;
    }
  }
  parts.push(current);
  return parts;
}

export async function sendTelegramMessage(
  chatId: number,
  text: string,
  replyMarkup?: { inline_keyboard: { text: string; callback_data: string }[][] }
): Promise<void> {
  const parts = splitMessage(text);
  for (let i = 0; i < parts.length; i++) {
    await sendTelegramPart(chatId, parts[i], i === parts.length - 1 ? replyMarkup : undefined);
  }
}

async function sendTelegramPart(
  chatId: number,
  text: string,
  replyMarkup?: { inline_keyboard: { text: string; callback_data: string }[][] }
): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("Missing TELEGRAM_BOT_TOKEN");

  const body: Record<string, unknown> = {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
  };
  if (replyMarkup) {
    body.reply_markup = replyMarkup;
  }

  const res = await fetch(`${TELEGRAM_API}/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const responseBody = await res.text();
    console.error("Telegram sendMessage failed:", responseBody);
  }
}

async function answerCallbackQuery(
  callbackQueryId: string,
  text?: string
): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("Missing TELEGRAM_BOT_TOKEN");

  const res = await fetch(
    `${TELEGRAM_API}/bot${token}/answerCallbackQuery`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        callback_query_id: callbackQueryId,
        text,
        show_alert: false,
      }),
    }
  );

  if (!res.ok) {
    const responseBody = await res.text();
    console.error("Telegram answerCallbackQuery failed:", responseBody);
  }
}

function isAllowedUser(userId: number): boolean {
  const allowed = process.env.ALLOWED_TELEGRAM_USER_ID;
  if (!allowed) return false;
  return String(userId) === allowed;
}

/** Parse MRR from bot input — accepts decimals with dot (e.g. "4.90"). */
function parseMrr(raw: string): number | null {
  const value = raw.trim();
  if (!/^\d+(\.\d+)?$/.test(value)) return null;

  const parsed = parseFloat(value);
  if (isNaN(parsed) || parsed < 0) return null;

  return Math.round(parsed * 100) / 100;
}

function parseLaunchDate(raw: string): string | null {
  const value = raw.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return value;
}

function parseYesNo(raw: string): boolean | null {
  const value = raw.trim().toLowerCase();
  if (["sì", "si", "s", "yes", "y", "true", "1"].includes(value)) return true;
  if (["no", "n", "false", "0"].includes(value)) return false;
  return null;
}

async function findProjectByIdPrefix(prefix: string): Promise<Project | null> {
  const data = await query<Project>(
    `select ${PROJECT_SELECT} from projects order by created_at asc`
  );

  const byCode = data.find((p) => p.code?.toLowerCase() === prefix.toLowerCase());
  if (byCode) return byCode;

  const matches = data.filter((p) =>
    p.id.toLowerCase().startsWith(prefix.toLowerCase())
  );

  if (matches.length === 0) return null;
  if (matches.length > 1) {
    throw new Error(
      `ID ambiguo "${prefix}" — corrisponde a ${matches.length} progetti. Usa più caratteri.`
    );
  }

  return matches[0];
}

async function findProjectByPrefixOrName(prefix: string): Promise<Project | null> {
  let project = await findProjectByIdPrefix(prefix);

  if (!project) {
    const escaped = prefix.replace(/[\\%_]/g, (c) => `\\${c}`);
    project = await queryOne<Project>(
      `select ${PROJECT_SELECT} from projects where name ilike $1 order by order_index asc limit 1`,
      [`%${escaped}%`]
    );
  }

  return project;
}

async function getSession(chatId: number): Promise<TelegramSession | null> {
  const row = await queryOne<{ chat_id: string; step: string; data: WizardData }>(
    `select chat_id, step, data from telegram_sessions where chat_id = $1`,
    [chatId]
  );
  if (!row) return null;
  return { chat_id: Number(row.chat_id), step: row.step, data: row.data };
}

async function setSession(
  chatId: number,
  step: string,
  data: WizardData
): Promise<void> {
  await query(
    `insert into telegram_sessions (chat_id, step, data, updated_at)
     values ($1, $2, $3::jsonb, now())
     on conflict (chat_id) do update
       set step = excluded.step, data = excluded.data, updated_at = now()`,
    [chatId, step, JSON.stringify(data)]
  );
}

async function clearSession(chatId: number): Promise<void> {
  await query(`delete from telegram_sessions where chat_id = $1`, [chatId]);
}

async function getConversationHistory(
  chatId: number
): Promise<ConversationMessage[]> {
  const session = await getSession(chatId);
  if (!session || session.step !== "conversation") return [];
  return (
    (session.data as unknown as { messages: ConversationMessage[] }).messages ??
    []
  );
}

async function saveConversationHistory(
  chatId: number,
  messages: ConversationMessage[]
): Promise<void> {
  const trimmed = messages.slice(-20);
  await setSession(chatId, "conversation", {
    messages: trimmed,
  } as unknown as WizardData);
}

function getProjectRoadmap(project: Project): RoadmapItem[] {
  return parseRoadmap((project as unknown as Record<string, unknown>).roadmap);
}

function findRoadmapItemByPrefix(
  items: RoadmapItem[],
  prefix: string
): RoadmapItem | null {
  const matches = items.filter((item) =>
    item.id.toLowerCase().startsWith(prefix.toLowerCase())
  );

  if (matches.length === 0) return null;
  if (matches.length > 1) {
    throw new Error(
      `ID roadmap ambiguo "${prefix}" — corrisponde a ${matches.length} item. Usa più caratteri.`
    );
  }

  return matches[0];
}

async function saveProjectRoadmap(
  projectId: string,
  roadmap: RoadmapItem[]
): Promise<void> {
  await query(`update projects set roadmap = $1::jsonb where id = $2`, [
    JSON.stringify(roadmap),
    projectId,
  ]);
  revalidateDashboard();
}

/** Pages are force-dynamic already; this also clears any cached render. */
function revalidateDashboard(): void {
  try {
    revalidatePath("/", "layout");
  } catch {
    // revalidatePath can throw outside a request scope; safe to ignore.
  }
}

function dbError(err: unknown): string {
  return err instanceof Error ? err.message : "errore sconosciuto";
}

function normalizeProjectStatus(raw: string): ProjectStatus | null {
  const value = raw.trim().toLowerCase();
  if (value === "dead") return "archived";
  if (PROJECT_STATUSES.includes(value as ProjectStatus)) {
    return value as ProjectStatus;
  }
  return null;
}

export async function executeTool(
  toolName: string,
  toolInput: Record<string, unknown>
): Promise<unknown> {
  try {
    switch (toolName) {
    case "list_projects": {
      let data;
      try {
        data = await query(
          `select id::text, code, is_top, is_public, name, status, total_revenue::float8 as total_revenue,
                  mrr::float8 as mrr, users_count
             from projects order by order_index asc`
        );
      } catch (err) {
        return { error: dbError(err) };
      }

      return (data as Array<Record<string, unknown>>).map(
        (p) => ({
          id: p.code ?? String(p.id).slice(0, 8),
          name: p.name,
          status: p.status,
          is_top: p.is_top,
          is_public: p.is_public,
          total_revenue: p.total_revenue,
          mrr: p.mrr,
          users_count: p.users_count,
        })
      );
    }

    case "get_project": {
      const { id_prefix } = toolInput as { id_prefix: string };
      const project = await findProjectByPrefixOrName(id_prefix);

      if (!project) return { error: `Progetto non trovato: ${id_prefix}` };
      return project;
    }

    case "update_project": {
      const idPrefix = String(toolInput.id_prefix ?? "");
      const field = String(toolInput.field ?? "").toLowerCase();
      const value = String(toolInput.value ?? "");

      const project = await findProjectByPrefixOrName(idPrefix);
      if (!project) {
        return { error: `Progetto non trovato per id "${idPrefix}".` };
      }

      const fieldMap: Record<string, string> = {
        status: "status",
        revenue: "total_revenue",
        total_revenue: "total_revenue",
        mrr: "mrr",
        goal: "mrr_goal",
        mrr_goal: "mrr_goal",
        prevmrr: "mrr_prev",
        mrr_prev: "mrr_prev",
        launch_date: "launch_date",
        idea_date: "idea_date",
        build_start_date: "build_start_date",
        users_count: "users_count",
        users: "users_count",
        next_milestone: "next_milestone",
        milestone: "next_milestone",
        private_notes: "private_notes",
        notes: "private_notes",
        public_notes: "public_notes",
        public: "is_public",
        is_public: "is_public",
        top: "is_top",
        is_top: "is_top",
        category: "category",
        url_site: "url_site",
        url_repo: "url_repo",
        url_substack: "url_substack",
      };

      const dbField = fieldMap[field];
      if (!dbField) {
        return {
          error:
            "Campo non riconosciuto. Usa: status, revenue, mrr, mrr_goal, mrr_prev, launch_date, idea_date, build_start_date, users_count, next_milestone, private_notes, public_notes, public, top, category, url_site, url_repo, url_substack.",
        };
      }
      let update: Record<string, unknown> = {};

      switch (dbField) {
        case "status": {
          const status = normalizeProjectStatus(value);
          if (!status) {
            return {
              error: `Status non valido. Valori: ${PROJECT_STATUSES.join(", ")}`,
            };
          }
          update = { status };
          break;
        }
        case "total_revenue":
        case "mrr":
        case "mrr_goal":
        case "mrr_prev": {
          const parsed = parseMrr(value);
          if (parsed === null) {
            return {
              error:
                "Valore numerico non valido. Usa un numero ≥ 0 con punto decimale (es. 49.00).",
            };
          }
          update = { [dbField]: parsed };
          break;
        }
        case "launch_date":
        case "idea_date":
        case "build_start_date": {
          const parsed = parseLaunchDate(value);
          if (!parsed) {
            return {
              error:
                "Data non valida. Usa il formato YYYY-MM-DD (es. 2024-09-01).",
            };
          }
          update = { [dbField]: parsed };
          break;
        }
        case "users_count": {
          const parsed = parseInt(value, 10);
          if (isNaN(parsed) || parsed < 0) {
            return { error: "Utenti deve essere un numero intero ≥ 0." };
          }
          update = { users_count: parsed };
          break;
        }
        case "next_milestone": {
          const text = value.trim();
          if (!text) return { error: "Specifica il testo della milestone." };
          update = { next_milestone: text };
          break;
        }
        case "private_notes":
        case "public_notes": {
          update = { [dbField]: value.trim() || null };
          break;
        }
        case "is_public":
        case "is_top": {
          const parsed = parseYesNo(value);
          if (parsed === null) return { error: "Valore non valido. Usa: si oppure no." };
          update = { [dbField]: parsed };
          break;
        }
        case "category": {
          const normalized = value.trim().toLowerCase();
          if (normalized !== "aziendale" && normalized !== "personale") {
            return {
              error: "Categoria non valida. Usa: aziendale o personale.",
            };
          }
          update = { category: normalized };
          break;
        }
        case "url_site":
        case "url_repo":
        case "url_substack": {
          update = { [dbField]: value.trim() || null };
          break;
        }
        default:
          return {
            error:
              "Campo non riconosciuto. Usa: status, revenue, mrr, mrr_goal, mrr_prev, launch_date, idea_date, build_start_date, users_count, next_milestone, private_notes, public_notes, public, top, category, url_site, url_repo, url_substack.",
          };
      }

      // dbField comes from the fieldMap whitelist above, never from raw input.
      let updated: { id: string; name: string } | null;
      try {
        updated = await queryOne<{ id: string; name: string }>(
          `update projects set ${dbField} = $1 where id = $2 returning id::text, name`,
          [update[dbField], project.id]
        );
      } catch (err) {
        return { error: `Errore aggiornamento: ${dbError(err)}` };
      }
      if (!updated) return { error: "Errore aggiornamento: progetto non trovato" };
      revalidateDashboard();

      return {
        success: true,
        project: updated.name,
        id: updated.id.slice(0, 8),
        field: dbField,
        update,
      };
    }

    case "create_project": {
      const name = String(toolInput.name ?? "").trim();
      const tagline = String(toolInput.tagline ?? "").trim();
      const status = normalizeProjectStatus(String(toolInput.status ?? ""));
      const url_site = toolInput.url_site
        ? String(toolInput.url_site).trim()
        : "";

      if (!name) return { error: "Il nome non può essere vuoto." };
      if (!tagline?.trim()) {
        return { error: "tagline obbligatoria per creare un progetto" };
      }
      if (tagline.length > 300) {
        return {
          error: `Tagline troppo lunga (${tagline.length}/300). Accorciala.`,
        };
      }
      if (!status) {
        return {
          error: `Status non valido. Valori: ${PROJECT_STATUSES.join(", ")}`,
        };
      }

      let created: { id: string; name: string } | null;
      try {
        created = await queryOne<{ id: string; name: string }>(
          `insert into projects (name, tagline, status, url_site, order_index)
           values ($1, $2, $3, $4,
                   (select coalesce(max(order_index), 0) + 1 from projects))
           returning id::text, name`,
          [name, tagline, status, url_site || null]
        );
      } catch (err) {
        return { error: `Insert fallito: ${dbError(err)}` };
      }
      if (!created) {
        return { error: "Insert completato ma nessun dato restituito" };
      }
      revalidateDashboard();

      return {
        success: true,
        id: created.id.slice(0, 8),
        name: created.name,
      };
    }

    case "delete_project": {
      const idPrefix = String(toolInput.id_prefix ?? "");
      const confirmed = Boolean(toolInput.confirmed);

      const project = await findProjectByPrefixOrName(idPrefix);
      if (!project) return { error: `Progetto non trovato: ${idPrefix}` };

      if (!confirmed) {
        return {
          awaiting_confirmation: true,
          project_name: project.name,
          message: `Conferma richiesta: scrivi 'sì confermo eliminazione ${project.name}' per procedere.`,
        };
      }

      try {
        await query(`delete from projects where id = $1`, [project.id]);
      } catch (err) {
        return { error: `Errore eliminazione: ${dbError(err)}` };
      }
      revalidateDashboard();
      return { deleted: true, name: project.name };
    }

    case "save_idea": {
      const title = String(toolInput.title ?? "").trim();
      const body = String(toolInput.body ?? "").trim();
      const source = toolInput.source
        ? String(toolInput.source).trim()
        : null;

      if (!title) return { error: "Il titolo non può essere vuoto." };
      if (!body) return { error: "Il corpo dell'idea non può essere vuoto." };

      let projectId: string | null = null;
      if (toolInput.project_id_prefix) {
        const project = await findProjectByPrefixOrName(
          String(toolInput.project_id_prefix)
        );
        if (!project) {
          return {
            error: `Progetto non trovato per id "${toolInput.project_id_prefix}".`,
          };
        }
        projectId = project.id;
      }

      try {
        return await queryOne(
          `insert into ideas (title, body, source, project_id)
           values ($1, $2, $3, $4)
           returning id::text, title, created_at::text`,
          [title, body, source, projectId]
        );
      } catch (err) {
        return { error: `Errore salvataggio idea: ${dbError(err)}` };
      }
    }

    case "list_ideas": {
      try {
        const status = toolInput.status ? String(toolInput.status) : null;
        return await query(
          `select id::text, title, body, source, status, project_id::text, created_at::text
             from ideas
            where ($1::text is null or status = $1)
            order by created_at desc`,
          [status]
        );
      } catch (err) {
        return { error: dbError(err) };
      }
    }

    case "add_timeline_event": {
      const idPrefix = String(toolInput.id_prefix ?? "");
      const type = String(toolInput.type ?? "");
      const date = String(toolInput.date ?? "");
      const title = String(toolInput.title ?? "").trim();

      const project = await findProjectByPrefixOrName(idPrefix);
      if (!project) {
        return { error: `Progetto non trovato per id "${idPrefix}".` };
      }

      if (!TIMELINE_EVENT_TYPES.includes(type as TimelineEventType)) {
        return {
          error: `Tipo non valido. Valori: ${TIMELINE_EVENT_TYPES.join(", ")}`,
        };
      }

      const eventDate = parseLaunchDate(date);
      if (!eventDate) {
        return { error: "Data non valida. Usa il formato YYYY-MM-DD." };
      }

      if (!title) {
        return { error: "Il titolo dell'evento non può essere vuoto." };
      }

      let created: { id: string; title: string; type: string; event_date: string } | null;
      try {
        created = await queryOne(
          `insert into project_timeline (project_id, type, event_date, title)
           values ($1, $2, $3, $4)
           returning id::text, title, type, event_date::text`,
          [project.id, type, eventDate, title]
        );
      } catch (err) {
        return { error: `Errore creazione evento: ${dbError(err)}` };
      }
      if (!created) return { error: "Errore creazione evento" };
      revalidateDashboard();

      return {
        ...created,
        id: created.id.slice(0, 8),
        project: project.name,
      };
    }

    case "list_timeline": {
      const idPrefix = String(toolInput.id_prefix ?? "");
      const project = await findProjectByPrefixOrName(idPrefix);
      if (!project) {
        return { error: `Progetto non trovato per id "${idPrefix}".` };
      }

      let data: Array<{ id: string; event_date: string; title: string; type: string }>;
      try {
        data = await query(
          `select id::text, event_date::text, title, type
             from project_timeline
            where project_id = $1
            order by event_date desc`,
          [project.id]
        );
      } catch (err) {
        return { error: dbError(err) };
      }

      return {
        project: project.name,
        events: data.map(
          (event: {
            id: string;
            event_date: string;
            title: string;
            type: string;
          }) => ({
            id: event.id.slice(0, 8),
            event_date: event.event_date,
            title: event.title,
            type: event.type,
          })
        ),
      };
    }

    case "add_roadmap_item": {
      const idPrefix = String(toolInput.id_prefix ?? "");
      const priority = String(toolInput.priority ?? "");
      const title = String(toolInput.title ?? "").trim();

      const project = await findProjectByPrefixOrName(idPrefix);
      if (!project) {
        return { error: `Progetto non trovato per id "${idPrefix}".` };
      }

      if (!ROADMAP_ITEM_PRIORITIES.includes(priority as RoadmapItemPriority)) {
        return {
          error: `Priorità non valida. Valori: ${ROADMAP_ITEM_PRIORITIES.join(", ")}`,
        };
      }

      if (!title) return { error: "Il titolo non può essere vuoto." };

      const roadmap = getProjectRoadmap(project);
      const newItem: RoadmapItem = {
        id: crypto.randomUUID(),
        title,
        status: "todo",
        priority: priority as RoadmapItemPriority,
      };

      await saveProjectRoadmap(project.id, [...roadmap, newItem]);

      return {
        project: project.name,
        item: {
          id: newItem.id.slice(0, 8),
          title: newItem.title,
          priority: newItem.priority,
          status: newItem.status,
        },
      };
    }

    case "update_roadmap_item": {
      const idPrefix = String(toolInput.id_prefix ?? "");
      const itemIdPrefix = String(toolInput.item_id_prefix ?? "");
      const status = String(toolInput.status ?? "") as RoadmapItemStatus;

      const project = await findProjectByPrefixOrName(idPrefix);
      if (!project) {
        return { error: `Progetto non trovato per id "${idPrefix}".` };
      }

      if (!["todo", "in_progress", "done"].includes(status)) {
        return {
          error: "Status non valido. Valori: todo, in_progress, done.",
        };
      }

      const roadmap = getProjectRoadmap(project);
      const item = findRoadmapItemByPrefix(roadmap, itemIdPrefix);
      if (!item) {
        return {
          error: `Item roadmap non trovato per id "${itemIdPrefix}".`,
        };
      }

      const updated = roadmap.map((entry) =>
        entry.id === item.id ? { ...entry, status } : entry
      );

      await saveProjectRoadmap(project.id, updated);

      return {
        project: project.name,
        item: { id: item.id.slice(0, 8), title: item.title, status },
      };
    }

    case "list_roadmap": {
      const idPrefix = String(toolInput.id_prefix ?? "");
      const project = await findProjectByPrefixOrName(idPrefix);
      if (!project) {
        return { error: `Progetto non trovato per id "${idPrefix}".` };
      }

      const roadmap = getProjectRoadmap(project);

      return {
        project: project.name,
        items: roadmap.map((item) => ({
          id: item.id.slice(0, 8),
          title: item.title,
          status: item.status,
          priority: item.priority,
        })),
      };
    }

    default:
      return { error: `Tool sconosciuto: ${toolName}` };
    }
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "errore sconosciuto",
    };
  }
}

async function runClaudeWithTools(
  chatId: number,
  userMessage: string
): Promise<string> {
  const history = await getConversationHistory(chatId);

  const messages = [
    ...history.map((m) => ({ role: m.role, content: m.content })),
    { role: "user" as const, content: userMessage },
  ];

  const Anthropic = (await import("@anthropic-ai/sdk")).default;
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const currentMessages = [...messages];

  while (true) {
    const response = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      tools: TOOLS as Parameters<typeof client.messages.create>[0]["tools"],
      messages: currentMessages,
    });

    if (response.stop_reason === "end_turn") {
      const textBlock = response.content.find((b) => b.type === "text");
      const finalText =
        textBlock?.type === "text" ? textBlock.text : "Fatto.";

      const updatedHistory: ConversationMessage[] = [
        ...history,
        { role: "user", content: userMessage },
        { role: "assistant", content: finalText },
      ];
      await saveConversationHistory(chatId, updatedHistory);

      return finalText;
    }

    if (response.stop_reason === "tool_use") {
      currentMessages.push({
        role: "assistant",
        content: response.content as never,
      });

      const toolBlocks = response.content.filter((b) => b.type === "tool_use");

      const toolResults = await Promise.all(
        toolBlocks.map(async (block) => {
          if (block.type !== "tool_use") return null;
          try {
            const result = await executeTool(
              block.name,
              block.input as Record<string, unknown>
            );
            const hasError =
              result !== null &&
              typeof result === "object" &&
              "error" in result;

            return {
              type: "tool_result" as const,
              tool_use_id: block.id,
              content: JSON.stringify(result),
              ...(hasError ? { is_error: true } : {}),
            };
          } catch (err) {
            return {
              type: "tool_result" as const,
              tool_use_id: block.id,
              content: `Errore: ${err instanceof Error ? err.message : "errore sconosciuto"}`,
              is_error: true,
            };
          }
        })
      );

      currentMessages.push({
        role: "user",
        content: toolResults.filter(Boolean) as never,
      });

      continue;
    }

    break;
  }

  return "Non ho capito. Puoi ripetere?";
}

async function handleUpdateCategory(
  idPrefix: string,
  category: ProjectCategory
): Promise<string> {
  const project = await findProjectByIdPrefix(idPrefix);

  if (!project) {
    throw new Error(`Progetto non trovato per id "${idPrefix}".`);
  }

  await query(`update projects set category = $1 where id = $2`, [
    category,
    project.id,
  ]);
  revalidateDashboard();

  return `${project.name} — categoria: ${category}`;
}

export async function handleTelegramCallback(
  userId: number,
  chatId: number,
  callbackQueryId: string,
  data: string
): Promise<void> {
  if (!isAllowedUser(userId)) {
    await answerCallbackQuery(callbackQueryId, "Non autorizzato.");
    return;
  }

  try {
    if (data.startsWith("toggle_category:")) {
      const [, idPrefix, rawCategory] = data.split(":");
      const category = normalizeCategory(rawCategory);
      const confirmMsg = await handleUpdateCategory(idPrefix, category);
      await answerCallbackQuery(callbackQueryId, confirmMsg);
      await sendTelegramMessage(chatId, `✓ ${confirmMsg}`);
      return;
    }

    await answerCallbackQuery(callbackQueryId, "Azione non riconosciuta.");
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Errore durante l'aggiornamento.";
    await answerCallbackQuery(callbackQueryId, message);
    await sendTelegramMessage(chatId, message);
  }
}

export async function handleTelegramUpdate(
  userId: number,
  chatId: number,
  text: string
): Promise<void> {
  if (!isAllowedUser(userId)) {
    await sendTelegramMessage(chatId, "Non autorizzato.");
    return;
  }

  const trimmed = text.trim();
  if (
    trimmed.toLowerCase() === "reset" ||
    trimmed.toLowerCase() === "/reset"
  ) {
    await clearSession(chatId);
    await sendTelegramMessage(chatId, "Conversazione resettata.");
    return;
  }

  const updateCategoryMatch = trimmed.match(
    /^\/update\s+(\S+)\s+category\s+(aziendale|personale)$/i
  );
  if (updateCategoryMatch) {
    const [, idPrefix, rawCategory] = updateCategoryMatch;
    try {
      const category = normalizeCategory(rawCategory);
      const message = await handleUpdateCategory(idPrefix, category);
      await sendTelegramMessage(chatId, `✓ ${message}`);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Errore durante l'aggiornamento.";
      await sendTelegramMessage(chatId, message);
    }
    return;
  }

  try {
    if (trimmed.startsWith("/")) {
      const { handleCommand } = await import("@/lib/telegram-commands");
      await sendTelegramMessage(chatId, await handleCommand(trimmed));
      return;
    }

    // Free-text assistant via the Claude API is opt-in (BOT_AI_ENABLED=true).
    if (process.env.BOT_AI_ENABLED !== "true") {
      const { HELP_TEXT } = await import("@/lib/telegram-commands");
      await sendTelegramMessage(
        chatId,
        `Usa i comandi, l'assistente AI è disattivato.\n\n${HELP_TEXT}`
      );
      return;
    }

    const response = await runClaudeWithTools(chatId, text);
    await sendTelegramMessage(chatId, response);
  } catch (error) {
    console.error("Claude bot error:", error);
    // Only the allowed user reaches this point, so showing the cause is safe and saves a trip to the logs.
    const detail =
      error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    await sendTelegramMessage(
      chatId,
      `Errore interno. Riprova tra qualche secondo.\n\nDettaglio: ${detail.slice(0, 500)}`
    );
  }
}
