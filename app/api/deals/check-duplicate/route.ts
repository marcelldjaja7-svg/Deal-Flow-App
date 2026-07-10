import type { NextRequest } from "next/server";

import { jsonError } from "@/lib/api-response";
import { findSimilarDeals } from "@/lib/deals/duplicates";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const companyName = searchParams.get("companyName") ?? "";
    const inquiry = searchParams.get("inquiry");
    const excludeId = searchParams.get("excludeId") ?? undefined;

    if (!companyName.trim()) {
      return jsonError("companyName is required", 400);
    }

    const matches = await findSimilarDeals(companyName, inquiry, excludeId);
    return Response.json({ data: matches });
  } catch (error) {
    console.error("GET /api/deals/check-duplicate failed:", error);
    return jsonError("Duplicate check failed", 500);
  }
}
