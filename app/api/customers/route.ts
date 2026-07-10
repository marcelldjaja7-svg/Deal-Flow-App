import type { NextRequest } from "next/server";

import { jsonError, jsonOk } from "@/lib/api-response";
import { listCustomerMasterData } from "@/lib/customers/service";
import type { DealProgress } from "@prisma/client";

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const progress = params.get("progress");
    const result = await listCustomerMasterData({
      search: params.get("search") ?? undefined,
      progress:
        progress && progress.length > 0
          ? (progress as DealProgress)
          : undefined,
    });
    return jsonOk(result);
  } catch (error) {
    console.error("GET /api/customers failed:", error);
    return jsonError("Failed to load customer information", 500);
  }
}
