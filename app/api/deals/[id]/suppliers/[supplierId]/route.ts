import type { NextRequest } from "next/server";

import { jsonError, jsonOk } from "@/lib/api-response";
import { deleteSupplierItem, updateSupplierItem } from "@/lib/deals/detail-service";
import type { SupplierItemInput } from "@/lib/deals/types";

type RouteContext = {
  params: Promise<{ id: string; supplierId: string }>;
};

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id, supplierId } = await context.params;
    const body = (await request.json()) as Partial<SupplierItemInput>;
    const result = await updateSupplierItem(id, supplierId, body);

    if (!result.success) {
      const status = result.errors.general === "Supplier item not found" ? 404 : 400;
      return jsonError("Failed to update supplier item", status, result.errors);
    }

    return jsonOk({
      data: result.data,
      deal: result.deal,
      suggestPromoteBacklog: result.suggestPromoteBacklog,
      suggestProgressOnDelivery: result.suggestProgressOnDelivery,
    });
  } catch (error) {
    console.error("PATCH /api/deals/[id]/suppliers/[supplierId] failed:", error);
    return jsonError("Failed to update supplier item", 500);
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const { id, supplierId } = await context.params;
    const result = await deleteSupplierItem(id, supplierId);

    if (!result.success) {
      return jsonError("Failed to delete supplier item", 404, result.errors);
    }

    return jsonOk({ deal: result.deal });
  } catch (error) {
    console.error("DELETE /api/deals/[id]/suppliers/[supplierId] failed:", error);
    return jsonError("Failed to delete supplier item", 500);
  }
}
