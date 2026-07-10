import type { NextRequest } from "next/server";

import { jsonError, jsonOk } from "@/lib/api-response";
import { listSupplierPipeline } from "@/lib/suppliers/service";

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const data = await listSupplierPipeline({
      supplier: params.get("supplier") ?? undefined,
      search: params.get("search") ?? undefined,
      dealProgress: params.get("dealProgress") ?? undefined,
    });
    return jsonOk(data);
  } catch (error) {
    console.error("GET /api/suppliers failed:", error);
    return jsonError("Failed to load suppliers", 500);
  }
}
