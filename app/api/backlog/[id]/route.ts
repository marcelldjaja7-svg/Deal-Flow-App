import type { NextRequest } from "next/server";

import { jsonError, jsonOk } from "@/lib/api-response";
import {
  promoteFromBacklog,
  removeBacklogItem,
} from "@/lib/backlog/service";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await request.json();

    if (body.action === "promote") {
      const result = await promoteFromBacklog(id);
      if (!result.success) {
        return jsonError("Promote failed", 404, result.errors);
      }
      return jsonOk({ success: true });
    }

    return jsonError("Unknown action", 400);
  } catch (error) {
    console.error("PATCH /api/backlog/[id] failed:", error);
    return jsonError("Failed to update backlog", 500);
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const result = await removeBacklogItem(id);

    if (!result.success) {
      return jsonError("Delete failed", 404, result.errors);
    }

    return jsonOk({ success: true });
  } catch (error) {
    console.error("DELETE /api/backlog/[id] failed:", error);
    return jsonError("Failed to remove backlog item", 500);
  }
}
