import {
  SCORE_CRITERIA,
  SCORE_KEYS,
  formatTotal,
  weightedTotal,
  type Scores,
} from "@/lib/scores";

type Props = { title: string; scores: Scores; open?: boolean };

export default function ScoreBars({ title, scores, open = false }: Props) {
  const total = weightedTotal(scores);
  return (
    <details open={open} className="mb-4 border border-[var(--border)]">
      <summary className="cursor-pointer bg-[var(--card)] px-3.5 py-3 font-bold">
        {title}{" "}
        <span className="font-mono text-sm font-normal text-[var(--muted-foreground)]">
          {total === null ? "incompleti" : `${formatTotal(total)} su 5`}
        </span>
      </summary>
      <dl className="p-3.5 text-sm">
        {SCORE_KEYS.map((key) => (
          <div key={key} className="my-2 grid grid-cols-[130px_minmax(0,1fr)] items-center gap-2.5">
            <dt>{SCORE_CRITERIA[key].label}</dt>
            <dd className="grid grid-cols-[minmax(0,1fr)_16px] items-center gap-2.5">
              <span className="grid grid-cols-5 gap-1" aria-hidden>
                {[1, 2, 3, 4, 5].map((n) => (
                  <span key={n} className={`h-2 ${n <= (scores[key] ?? 0) ? "bg-[var(--accent)]" : "bg-[var(--border)]"}`} />
                ))}
              </span>
              <span className="font-mono text-[var(--muted-foreground)]">{scores[key] ?? "–"}</span>
            </dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
