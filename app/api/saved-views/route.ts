import type { NextRequest } from "next/server";

import { jsonError } from "@/lib/api-response";
import { createSavedView, listSavedViews } from "@/lib/saved-views/service";

export async function GET(request: NextRequest) {
  try {
    const entityType = request.nextUrl.searchParams.get("entityType") ?? undefined;
    const views = await listSavedViews(entityType);
    return Response.json({ data: views });
  } catch (error) {
    console.error("GET /api/saved-views failed:", error);
    return jsonError("Failed to load saved views", 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body.name?.trim()) {
      return jsonError("View name is required", 400);
    }
    const view = await createSavedView({
      name: body.name,
      entityType: body.entityType ?? "deals",
      filters: body.filters ?? {},
      sort: body.sort ?? { field: "updatedAt", order: "desc" },
      columns: body.columns,
    });
    return Response.json({ data: view }, { status: 201 });
  } catch (error) {
    console.error("POST /api/saved-views failed:", error);
    return jsonError("Failed to save view", 500);
  }
}
