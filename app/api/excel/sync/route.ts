import type { NextRequest } from "next/server";

import { jsonError } from "@/lib/api-response";
import { syncExcelFromCloud } from "@/lib/excel/cloud-sync";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const result = await syncExcelFromCloud({
      resolutions: body.resolutions,
    });
    return Response.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Sync failed";
    console.error("POST /api/excel/sync failed:", error);
    return jsonError(message, 500);
  }
}
