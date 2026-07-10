import type { NextRequest } from "next/server";

import { jsonError, jsonOk } from "@/lib/api-response";
import { deleteDeal, getDealById, updateDeal } from "@/lib/deals/service";
import type { DealInput } from "@/lib/deals/types";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const deal = await getDealById(id);

    if (!deal) {
      return jsonError("Deal not found", 404);
    }

    return jsonOk({ data: deal });
  } catch (error) {
    console.error("GET /api/deals/[id] failed:", error);
    return jsonError("Failed to fetch deal", 500);
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as Partial<DealInput>;
    const result = await updateDeal(id, body);

    if (!result.success) {
      const status = result.errors.general === "Deal not found" ? 404 : 400;
      return jsonError("Update failed", status, result.errors);
    }

    return jsonOk({ data: result.data });
  } catch (error) {
    console.error("PATCH /api/deals/[id] failed:", error);
    return jsonError("Failed to update deal", 500);
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const result = await deleteDeal(id);

    if (!result.success) {
      const status =
        result.errors.general === "Deal not found"
          ? 404
          : result.errors.general?.includes("issued supplier POs")
            ? 400
            : 400;
      return jsonError("Delete failed", status, result.errors);
    }

    return jsonOk({ success: true });
  } catch (error) {
    console.error("DELETE /api/deals/[id] failed:", error);
    return jsonError("Failed to delete deal", 500);
  }
}
