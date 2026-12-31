import Link from "next/link";
import {
  MAIN_PROJECT_CODE,
  STATUS_HEX,
  STATUS_XP,
  projectHref,
  projectInitials,
  type ProjectSummary,
} from "@/types/project";
import Status from "./Status";
import VisibilityToggle from "./VisibilityToggle";

const LOGOS: Record<string, string> = {
  P001: "/projects/opfanta.png",
  P004: "/projects/x-tras.png",
};

type Props = { project: ProjectSummary; isAdmin: boolean; showTop?: boolean };

export default function ProjectCard({ project, isAdmin, showTop = false }: Props) {
  const color = STATUS_HEX[project.status];
  const logo = project.code ? LOGOS[project.code] : undefined;
  const isMain = project.code === MAIN_PROJECT_CODE;

  return (
    <article
      className={`relative flex min-h-[208px] flex-col gap-3.5 border bg-[var(--card)] p-[18px] transition duration-150 focus-within:border-[var(--accent)] hover:border-[var(--accent)] motion-safe:hover:-translate-y-[3px] ${
        isMain ? "border-[var(--accent)] shadow-[4px_4px_0_#c6ff3d]" : "border-[var(--border)]"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden border-2 bg-[var(--background)] font-bold"
          style={{ borderColor: color, color }}
          aria-hidden
        >
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt="" className="h-full w-full object-contain" />
          ) : (
            projectInitials(project.name)
          )}
        </span>
        <Status status={project.status} />
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="text-[19px] font-bold leading-tight">
          {/* The ::after layer makes the whole card clickable. */}
          <Link
            href={projectHref(project)}
            className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-[var(--ring)]"
          >
            {project.name}
          </Link>
        </h3>
        <p className="mt-1.5 line-clamp-3 text-sm leading-snug text-[var(--muted-foreground)]">
          {project.tagline}
        </p>
      </div>

      <div className="grid grid-cols-5 gap-1" aria-hidden>
        {[1, 2, 3, 4, 5].map((step) => (
          <span
            key={step}
            className="h-1.5"
            style={{ backgroundColor: step <= STATUS_XP[project.status] ? color : "var(--border)" }}
          />
        ))}
      </div>

      <div className="flex justify-between gap-3 text-[13px] text-[var(--muted-foreground)]">
        <span className="truncate">{project.container_name}</span>
        {(isMain || (showTop && project.is_top)) && (
          <b className="whitespace-nowrap text-[var(--accent)]">
            {isMain ? "Prodotto principale" : "Priorità"}
          </b>
        )}
      </div>

      {isAdmin && (
        <div className="relative z-10 -mb-2 border-t border-[var(--border)] pt-1">
          <VisibilityToggle projectId={project.id} projectName={project.name} isPublic={project.is_public} />
        </div>
      )}
    </article>
  );
}
