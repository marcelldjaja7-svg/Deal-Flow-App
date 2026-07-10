import type { NextRequest } from "next/server";
import { BacklogPriority, BacklogReason } from "@prisma/client";

import { jsonError, jsonOk } from "@/lib/api-response";
import { addToBacklog, listBacklogItems } from "@/lib/backlog/service";

export async function GET() {
  try {
    const items = await listBacklogItems();
    return jsonOk({ data: items });
  } catch (error) {
    console.error("GET /api/backlog failed:", error);
    return jsonError("Failed to load backlog", 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = await addToBacklog({
      dealId: body.dealId,
      reason: body.reason as BacklogReason,
      priority: body.priority as BacklogPriority,
      notes: body.notes,
      followUpDate: body.followUpDate,
      owner: body.owner,
    });

    if (!result.success) {
      return jsonError("Failed to add to backlog", 400, result.errors);
    }

    return jsonOk({ success: true }, { status: 201 });
  } catch (error) {
    console.error("POST /api/backlog failed:", error);
    return jsonError("Failed to add to backlog", 500);
  }
}
