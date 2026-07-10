import type { NextRequest } from "next/server";

import { jsonError, jsonOk } from "@/lib/api-response";
import { createLineItem } from "@/lib/deals/detail-service";
import type { LineItemInput } from "@/lib/deals/types";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as LineItemInput;
    const result = await createLineItem(id, body);

    if (!result.success) {
      const status = result.errors.general === "Deal not found" ? 404 : 400;
      return jsonError("Failed to create line item", status, result.errors);
    }

    return jsonOk({ data: result.data, deal: result.deal, warnings: result.warnings }, { status: 201 });
  } catch (error) {
    console.error("POST /api/deals/[id]/line-items failed:", error);
    return jsonError("Failed to create line item", 500);
  }
}
