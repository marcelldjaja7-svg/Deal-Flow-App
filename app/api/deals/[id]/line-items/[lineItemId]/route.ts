import type { NextRequest } from "next/server";

import { jsonError, jsonOk } from "@/lib/api-response";
import { deleteLineItem, updateLineItem } from "@/lib/deals/detail-service";
import type { LineItemInput } from "@/lib/deals/types";

type RouteContext = {
  params: Promise<{ id: string; lineItemId: string }>;
};

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id, lineItemId } = await context.params;
    const body = (await request.json()) as Partial<LineItemInput>;
    const result = await updateLineItem(id, lineItemId, body);

    if (!result.success) {
      const status = result.errors.general === "Line item not found" ? 404 : 400;
      return jsonError("Failed to update line item", status, result.errors);
    }

    return jsonOk({ data: result.data, deal: result.deal, warnings: result.warnings });
  } catch (error) {
    console.error("PATCH /api/deals/[id]/line-items/[lineItemId] failed:", error);
    return jsonError("Failed to update line item", 500);
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const { id, lineItemId } = await context.params;
    const result = await deleteLineItem(id, lineItemId);

    if (!result.success) {
      return jsonError("Failed to delete line item", 404, result.errors);
    }

    return jsonOk({ deal: result.deal, warnings: result.warnings });
  } catch (error) {
    console.error("DELETE /api/deals/[id]/line-items/[lineItemId] failed:", error);
    return jsonError("Failed to delete line item", 500);
  }
}
