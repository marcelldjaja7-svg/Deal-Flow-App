import type { NextRequest } from "next/server";

import { getAnalyticsData } from "@/lib/analytics/service";

export async function GET(request: NextRequest) {
  try {
    const periodDays = Number(request.nextUrl.searchParams.get("period") ?? 90);
    const data = await getAnalyticsData(
      Number.isFinite(periodDays) ? periodDays : 90,
    );
    return Response.json({ data });
  } catch (error) {
    console.error("GET /api/analytics failed:", error);
    return Response.json({ error: "Failed to load analytics" }, { status: 500 });
  }
}
