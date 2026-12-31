export const SCORE_KEYS = [
  "domanda",
  "vantaggio",
  "test_rapido",
  "leggerezza",
  "convinzione",
  "ricavo_ricorrente",
] as const;
export type ScoreKey = (typeof SCORE_KEYS)[number];

/** Votes from 1 to 5. A missing key means "not voted yet". */
export type Scores = Partial<Record<ScoreKey, number>>;

export const SCORE_CRITERIA: Record<
  ScoreKey,
  { label: string; weight: number; low: string; high: string }
> = {
  domanda: {
    label: "Domanda",
    weight: 30,
    low: "nessuna prova oltre la tua idea",
    high: "utenti o clienti che pagano",
  },
  vantaggio: {
    label: "Vantaggio",
    weight: 25,
    low: "settore dove non hai accesso",
    high: "sai già chi è il primo cliente",
  },
  test_rapido: {
    label: "Test rapido",
    weight: 15,
    low: "serve prodotto o capitale prima di sapere",
    high: "test chiuso in 2 settimane senza spendere",
  },
  leggerezza: {
    label: "Leggerezza",
    weight: 10,
    low: "capitale o presenza continua",
    high: "nessun capitale, poca manutenzione",
  },
  convinzione: {
    label: "Convinzione",
    weight: 10,
    low: "aperta per scrupolo",
    high: "lo faresti anche senza prove",
  },
  ricavo_ricorrente: {
    label: "Ricavo ricorrente",
    weight: 10,
    low: "nessun ricavo",
    high: "abbonamento naturale",
  },
};

/** Weighted total out of 5, or null until every criterion has a vote. */
export function weightedTotal(scores: Scores): number | null {
  let sum = 0;
  for (const key of SCORE_KEYS) {
    const vote = scores[key];
    if (!vote) return null;
    sum += vote * SCORE_CRITERIA[key].weight;
  }
  return Math.round(sum) / 100;
}

export function formatTotal(total: number): string {
  return total.toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function parseScores(input: unknown): Scores | null {
  if (typeof input !== "object" || input === null) return null;
  const scores: Scores = {};
  for (const key of SCORE_KEYS) {
    const vote = Number((input as Record<string, unknown>)[key]);
    if (Number.isInteger(vote) && vote >= 1 && vote <= 5) scores[key] = vote;
  }
  return Object.keys(scores).length > 0 ? scores : null;
}
