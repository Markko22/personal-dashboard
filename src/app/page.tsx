import DashboardShell from "@/components/DashboardShell";
import { fetchAllProjects } from "@/lib/data";
import type { PrivateProject } from "@/types/project";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export default async function Home() {
  let projects: PrivateProject[] = [];
  try {
    projects = await fetchAllProjects();
  } catch (error) {
    console.error("Failed to fetch projects:", error);
  }

  return (
    <DashboardShell
      initialProjects={projects}
      viewMode="private"
      headerTitle="PROGETTI"
      headerSubtitle="Tutto quello che sto costruendo"
      showCategoryBadge
      groupByCategory
      enableCategoryFilter
    />
  );
}
