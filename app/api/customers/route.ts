import type { NextRequest } from "next/server";

import { jsonError, jsonOk } from "@/lib/api-response";
import { listCustomerRecords } from "@/lib/customers/service";
import type { DealProgress } from "@prisma/client";

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const progress = params.get("progress");
    const items = await listCustomerRecords({
      search: params.get("search") ?? undefined,
      progress:
        progress && progress.length > 0
          ? (progress as DealProgress)
          : undefined,
    });
    return jsonOk({ data: items });
  } catch (error) {
    console.error("GET /api/customers failed:", error);
    return jsonError("Failed to load customer information", 500);
  }
}
