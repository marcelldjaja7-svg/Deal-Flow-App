import type { NextRequest } from "next/server";

import { jsonError, jsonOk } from "@/lib/api-response";
import {
  deleteSupplierMaster,
  updateSupplierMaster,
} from "@/lib/supplier-masters/service";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const result = await updateSupplierMaster(id, body);
    if (!result.success) {
      return jsonError("Update failed", 400, result.errors);
    }
    return jsonOk({ data: result.data });
  } catch (error) {
    console.error("PATCH /api/supplier-directory/[id] failed:", error);
    return jsonError("Failed to update supplier", 500);
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const result = await deleteSupplierMaster(id);
    if (!result.success) {
      return jsonError("Delete failed", 404, result.errors);
    }
    return jsonOk({ success: true });
  } catch (error) {
    console.error("DELETE /api/supplier-directory/[id] failed:", error);
    return jsonError("Failed to delete supplier", 500);
  }
}
