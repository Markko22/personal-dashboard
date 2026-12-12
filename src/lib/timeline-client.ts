import type { TimelineEvent } from "@/types/project";

/** Client-side helper: reads a project's timeline through the server API. */
export async function fetchProjectTimeline(
  projectId: string
): Promise<TimelineEvent[]> {
  const res = await fetch(`/api/timeline/${projectId}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Timeline request failed (${res.status})`);
  return (await res.json()) as TimelineEvent[];
}
