import type { NextRequest } from "next/server";

import { jsonError, jsonOk } from "@/lib/api-response";
import { createSupplierItem } from "@/lib/deals/detail-service";
import type { SupplierItemInput } from "@/lib/deals/types";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as SupplierItemInput;
    const result = await createSupplierItem(id, body);

    if (!result.success) {
      const status = result.errors.general === "Deal not found" ? 404 : 400;
      return jsonError("Failed to create supplier item", status, result.errors);
    }

    return jsonOk({ data: result.data, deal: result.deal }, { status: 201 });
  } catch (error) {
    console.error("POST /api/deals/[id]/suppliers failed:", error);
    return jsonError("Failed to create supplier item", 500);
  }
}
