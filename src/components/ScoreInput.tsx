"use client";

import { useState } from "react";
import {
  SCORE_CRITERIA,
  SCORE_KEYS,
  formatTotal,
  weightedTotal,
  type Scores,
} from "@/lib/scores";

type Props = { initial: Scores | null; ai: Scores | null; onChange: () => void };

export default function ScoreInput({ initial, ai, onChange }: Props) {
  const [scores, setScores] = useState<Scores>(initial ?? {});
  const total = weightedTotal(scores);
  const aiTotal = ai ? weightedTotal(ai) : null;
  const update = (next: Scores) => {
    setScores(next);
    onChange();
  };

  return (
    <div>
      <p className="mb-3 text-sm text-[var(--muted-foreground)]" aria-live="polite">
        Il tuo totale:{" "}
        <b className="text-[var(--foreground)]">
          {total === null ? "mancano dei voti" : `${formatTotal(total)} su 5`}
        </b>
        {aiTotal !== null && `. Stima AI: ${formatTotal(aiTotal)}`}
      </p>
      {SCORE_KEYS.map((key) => {
        const { label, weight, low, high } = SCORE_CRITERIA[key];
        return (
          <fieldset key={key} className="mb-4">
            <legend className="text-sm">
              <b>{label}</b>{" "}
              <span className="text-[var(--muted-foreground)]">
                peso {weight}%{ai?.[key] ? `, AI ${ai[key]}` : ""}
              </span>
            </legend>
            <div className="mt-1.5 grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <label
                  key={n}
                  className={`flex min-h-[44px] cursor-pointer items-center justify-center border font-mono font-bold focus-within:outline focus-within:outline-2 focus-within:outline-[var(--ring)] ${
                    scores[key] === n
                      ? "border-[var(--accent)] bg-[var(--accent)] text-[#0b0c17]"
                      : "border-[#343a66] bg-[var(--card)]"
                  }`}
                >
                  <input
                    type="radio"
                    name={`score_${key}`}
                    value={n}
                    checked={scores[key] === n}
                    onChange={() => update({ ...scores, [key]: n })}
                    className="sr-only"
                  />
                  {n}
                </label>
              ))}
            </div>
            <p className="mt-1 text-[13px] text-[var(--muted)]">1: {low}. 5: {high}.</p>
          </fieldset>
        );
      })}
      <div className="flex flex-wrap gap-x-5">
        {ai && (
          <button type="button" onClick={() => update({ ...ai, ...scores })} className="min-h-[44px] text-sm underline underline-offset-4">
            Completa con la stima AI
          </button>
        )}
        {Object.keys(scores).length > 0 && (
          <button type="button" onClick={() => update({})} className="min-h-[44px] text-sm underline underline-offset-4">
            Azzera i voti
          </button>
        )}
      </div>
    </div>
  );
}
