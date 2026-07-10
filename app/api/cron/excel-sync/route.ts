import type { NextRequest } from "next/server";

import { jsonError } from "@/lib/api-response";
import { syncExcelFromCloud } from "@/lib/excel/cloud-sync";

function authorize(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

export async function POST(request: NextRequest) {
  if (!authorize(request)) {
    return jsonError("Unauthorized", 401);
  }

  try {
    const result = await syncExcelFromCloud();
    return Response.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Excel sync failed";
    return jsonError(message, 500);
  }
}
