import type { NextRequest } from "next/server";

import { jsonError } from "@/lib/api-response";
import { runDailySummaryCron } from "@/lib/cron/daily-summary";

function authorize(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = request.headers.get("authorization");
  return header === `Bearer ${secret}`;
}

export async function POST(request: NextRequest) {
  if (!authorize(request)) {
    return jsonError("Unauthorized", 401);
  }

  try {
    const force = request.nextUrl.searchParams.get("force") === "true";
    const result = await runDailySummaryCron({ force });
    return Response.json(result);
  } catch (error) {
    console.error("POST /api/cron/daily-summary failed:", error);
    return jsonError("Cron job failed", 500);
  }
}

export async function GET(request: NextRequest) {
  return POST(request);
}
