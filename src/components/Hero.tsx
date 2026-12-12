import type { AziendaleProject, PrivateProject } from "@/types/project";
import Avatar from "./Avatar";
import { SOCIAL_LINKS, SocialIcon } from "./Sidebar";

type ProjectItem = AziendaleProject | PrivateProject;

type Props = {
  projects: ProjectItem[];
};

export default function Hero({ projects }: Props) {
  const live = projects.filter((p) => p.status === "live" || p.status === "beta").length;
  const building = projects.filter((p) => p.status === "building").length;
  const ideas = projects.filter((p) => p.status === "idea").length;

  const stats = [
    { label: "Live", value: live, accent: true },
    { label: "In corso", value: building },
    { label: "Idee", value: ideas },
    { label: "Progetti", value: projects.length },
  ];

  return (
    <header className="mb-8 border-b border-[var(--border)] pb-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex items-start gap-4">
          <Avatar />
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--foreground)] md:text-3xl">
              Marco Pontello
            </h1>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-[var(--muted-foreground)]">
              Non-tech founder, zero CS background. Costruisco prodotti digitali
              partendo da problemi reali.
            </p>
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
              {SOCIAL_LINKS.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    target={link.icon === "email" ? undefined : "_blank"}
                    rel={link.icon === "email" ? undefined : "noopener noreferrer"}
                    className="inline-flex items-center gap-1.5 text-xs text-[var(--muted-foreground)] transition-colors hover:text-[var(--foreground)]"
                  >
                    <SocialIcon type={link.icon} />
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <dl className="grid grid-cols-4 gap-2 sm:gap-3">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="min-w-[72px] rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2.5"
            >
              <dt className="text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
                {stat.label}
              </dt>
              <dd
                className={`mt-1 text-xl font-semibold tabular-nums ${
                  stat.accent ? "text-[var(--accent)]" : "text-[var(--foreground)]"
                }`}
              >
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </header>
  );
}
