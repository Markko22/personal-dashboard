import type { ProjectSummary } from "@/types/project";
import ProjectCard from "./ProjectCard";

type Props = { projects: ProjectSummary[]; isAdmin: boolean; showTop?: boolean };

export default function CardGrid({ projects, isAdmin, showTop }: Props) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-[repeat(auto-fill,minmax(262px,1fr))]">
      {projects.map((project) => (
        <ProjectCard key={project.id} project={project} isAdmin={isAdmin} showTop={showTop} />
      ))}
    </div>
  );
}
