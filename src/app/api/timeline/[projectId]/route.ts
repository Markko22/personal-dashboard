import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { fetchProjectTimeline } from "@/lib/data";
import { queryOne } from "@/lib/db";

export const dynamic = "force-dynamic";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type RouteContext = { params: { projectId: string } };

export async function GET(_request: Request, { params }: RouteContext) {
  const { projectId } = params;
  if (!UUID_RE.test(projectId)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  // Visitors without the private cookie only see timelines of public (aziendale) projects.
  if (!(await isAuthenticated())) {
    const visible = await queryOne(
      `select 1 from projects_aziendali_safe where id = $1`,
      [projectId]
    );
    if (!visible) return NextResponse.json([], { status: 200 });
  }

  try {
    const events = await fetchProjectTimeline(projectId);
    return NextResponse.json(events);
  } catch (error) {
    console.error("Failed to fetch timeline:", error);
    return NextResponse.json({ error: "Timeline unavailable" }, { status: 500 });
  }
}
