import type { NextRequest } from "next/server";

import { jsonError, jsonOk } from "@/lib/api-response";
import { setDealFinished } from "@/lib/deals/finish";
import { getDealById } from "@/lib/deals/service";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as { finished?: boolean };

    if (typeof body.finished !== "boolean") {
      return jsonError("finished (boolean) is required", 400);
    }

    const result = await setDealFinished(id, body.finished);

    if (!result.success) {
      const status = result.errors.general === "Deal not found" ? 404 : 400;
      return jsonError(result.errors.general ?? "Update failed", status, result.errors);
    }

    const deal = await getDealById(id);
    return jsonOk({ data: deal });
  } catch (error) {
    console.error("PATCH /api/deals/[id]/finish failed:", error);
    return jsonError("Failed to update finish status", 500);
  }
}
