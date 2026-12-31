import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { fetchArchivedIdeas } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Archivio, Marco Pontello" };

export default async function ArchivePage() {
  if (!isAdmin()) redirect("/accedi");
  const ideas = await fetchArchivedIdeas();

  return (
    <>
      <h1 className="text-[34px] font-bold leading-tight">Archivio</h1>
      <p className="mb-6 mt-1.5 text-[var(--muted-foreground)]">
        {ideas.length} idee chiuse o unite ad altre, con il motivo. Questa pagina la vedi solo tu.
      </p>
      <ul className="border border-[var(--border)]">
        {ideas.map((idea) => (
          <li key={idea.code} className="border-b border-[var(--border)] px-3 py-3 last:border-b-0">
            {idea.name}
            <span className="block text-sm text-[var(--muted-foreground)]">
              {idea.merged_into ? `Unita a ${idea.merged_into}` : idea.reason}
              {idea.notes && `. ${idea.notes}`}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
