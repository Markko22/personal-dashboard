import { formatMrr, type AziendaleProject, type PrivateProject } from "@/types/project";
import Avatar from "./Avatar";
import { SOCIAL_LINKS, SocialIcon } from "./Sidebar";

type ProjectItem = AziendaleProject | PrivateProject;

type Props = {
  projects: ProjectItem[];
};

function sum(projects: ProjectItem[], key: "mrr" | "mrr_goal" | "users_count") {
  return projects.reduce(
    (acc, p) => acc + (key in p ? Number((p as PrivateProject)[key]) || 0 : 0),
    0
  );
}

export default function Hero({ projects }: Props) {
  const live = projects.filter((p) => p.status === "live" || p.status === "beta").length;
  const building = projects.filter((p) => p.status === "building").length;
  const ideas = projects.filter((p) => p.status === "idea").length;
  const users = sum(projects, "users_count");
  const mrr = sum(projects, "mrr");
  const goalSum = sum(projects, "mrr_goal");
  const goal = goalSum > 0 ? goalSum : 100;
  const progress = Math.min(100, Math.max(mrr > 0 ? 2 : 0, (mrr / goal) * 100));

  const stats = [
    { label: "Live", value: live, color: "#c6ff3d" },
    { label: "In corso", value: building, color: "#3ddcff" },
    { label: "Idee", value: ideas, color: "#ffb547" },
    { label: "Utenti", value: users, color: "var(--foreground)" },
  ];

  return (
    <header className="mb-12">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-8">
        <span className="flex items-center gap-2.5 font-mono text-sm font-bold tracking-[0.08em]">
          <span className="h-3 w-3 bg-[var(--accent)] shadow-[0_0_12px_#c6ff3d]" aria-hidden />
          MARCO.BUILDS
        </span>
        <a
          href="https://www.linkedin.com/in/marco-pontello-40383047"
          target="_blank"
          rel="noopener noreferrer"
          className="bg-[var(--accent)] px-4 py-3 font-mono text-[13px] font-bold text-[#0b0c17] shadow-[4px_4px_0_#8b7bff] transition-transform hover:-translate-y-0.5"
        >
          Contattami
        </a>
      </div>

      <div className="flex flex-col gap-8 xl:flex-row xl:items-stretch">
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-5">
          <span className="font-mono text-xs tracking-[0.12em] text-[var(--accent)]">
            PLAYER 01 · NON-TECH FOUNDER · BUILD IN PUBLIC
          </span>
          <h1 className="text-4xl font-bold leading-[1.03] tracking-[-0.02em] md:text-5xl 2xl:text-6xl">
            Costruisco prodotti digitali partendo da{" "}
            <span className="text-[var(--accent)]">problemi reali</span>.
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-[var(--muted-foreground)] md:text-lg">
            Zero background CS. Qui tengo il punteggio di tutto quello che lancio,
            costruisco e metto in pausa.
          </p>
          <ul className="flex flex-wrap gap-2">
            {SOCIAL_LINKS.map((link) => (
              <li key={link.label}>
                <a
                  href={link.href}
                  target={link.icon === "email" ? undefined : "_blank"}
                  rel={link.icon === "email" ? undefined : "noopener noreferrer"}
                  className="inline-flex min-h-[44px] items-center gap-2 border border-[#343a66] bg-[var(--card)] px-3.5 font-mono text-xs text-[var(--foreground)] transition-colors hover:border-[var(--accent)]"
                >
                  <SocialIcon type={link.icon} />
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex w-full shrink-0 flex-col gap-5 border-2 border-[var(--accent-2)] bg-[var(--card)] p-6 shadow-[8px_8px_0_#8b7bff] xl:w-[380px]">
          <div className="flex items-center gap-4">
            <Avatar size={68} />
            <div className="min-w-0">
              <p className="text-xl font-bold">Marco Pontello</p>
              <p className="mt-1 font-mono text-xs text-[var(--muted-foreground)]">
                LVL {projects.length} · {live} prodotti live
              </p>
            </div>
          </div>

          <div>
            <div className="flex justify-between font-mono text-[11px] text-[var(--muted-foreground)]">
              <span>XP · MRR totale</span>
              <span>
                {formatMrr(mrr)} / {formatMrr(goal)}
              </span>
            </div>
            <div className="mt-2 h-3 border border-[#343a66] bg-[var(--background)]">
              <div className="h-full bg-[var(--accent)]" style={{ width: `${progress}%` }} />
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-3">
            {stats.map((stat) => (
              <div key={stat.label} className="bg-[var(--background)] px-4 py-3">
                <dt className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--muted-foreground)]">
                  {stat.label}
                </dt>
                <dd className="mt-1 text-3xl font-bold tabular-nums" style={{ color: stat.color }}>
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </header>
  );
}
