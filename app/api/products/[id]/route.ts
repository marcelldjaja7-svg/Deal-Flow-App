import type { NextRequest } from "next/server";

import { jsonError } from "@/lib/api-response";
import { deleteProductMaster, updateProductMaster } from "@/lib/products/service";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const product = await updateProductMaster(id, body);
    return Response.json({ data: product });
  } catch (error) {
    console.error("PATCH /api/products/[id] failed:", error);
    return jsonError("Failed to update product", 500);
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    await deleteProductMaster(id);
    return Response.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/products/[id] failed:", error);
    return jsonError("Failed to delete product", 500);
  }
}
