import type { NextRequest } from "next/server";

import { jsonError } from "@/lib/api-response";
import { deleteSavedView } from "@/lib/saved-views/service";

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    await deleteSavedView(id);
    return Response.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/saved-views/[id] failed:", error);
    return jsonError("Failed to delete saved view", 500);
  }
}
