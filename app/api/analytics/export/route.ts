import type { NextRequest } from "next/server";

import { renderAnalyticsHtml, renderAnalyticsPdfBuffer } from "@/lib/analytics/export";

export async function GET(request: NextRequest) {
  try {
    const periodDays = Number(request.nextUrl.searchParams.get("period") ?? 90);
    const format = request.nextUrl.searchParams.get("format") ?? "pdf";
    const period = Number.isFinite(periodDays) ? periodDays : 90;

    if (format === "html") {
      const html = await renderAnalyticsHtml(period);
      return new Response(html, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Content-Disposition": 'attachment; filename="analytics-report.html"',
        },
      });
    }

    const buffer = await renderAnalyticsPdfBuffer(period);
    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="analytics-report.pdf"',
      },
    });
  } catch (error) {
    console.error("GET /api/analytics/export failed:", error);
    return Response.json({ error: "Export failed" }, { status: 500 });
  }
}
