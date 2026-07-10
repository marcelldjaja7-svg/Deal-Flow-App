import { DealProgress, DealStatus } from "@prisma/client";
import type { NextRequest } from "next/server";

import { jsonError, jsonOk } from "@/lib/api-response";
import { SORTABLE_DEAL_FIELDS } from "@/lib/deals/constants";
import {
  bulkUpdateDeals,
  createDeal,
  listDeals,
} from "@/lib/deals/service";
import type { DealInput } from "@/lib/deals/types";

function parseListQuery(request: NextRequest) {
  const params = request.nextUrl.searchParams;

  const sort = params.get("sort");
  const progress = params.get("progress");
  const status = params.get("status");

  return {
    search: params.get("search") ?? undefined,
    progress:
      progress && Object.values(DealProgress).includes(progress as DealProgress)
        ? (progress as DealProgress)
        : undefined,
    status:
      status && Object.values(DealStatus).includes(status as DealStatus)
        ? (status as DealStatus)
        : undefined,
    includeBacklogged: params.get("includeBacklogged") === "true",
    sort:
      sort && SORTABLE_DEAL_FIELDS.includes(sort as (typeof SORTABLE_DEAL_FIELDS)[number])
        ? (sort as (typeof SORTABLE_DEAL_FIELDS)[number])
        : undefined,
    order: (params.get("order") === "asc" ? "asc" : "desc") as "asc" | "desc",
    page: Number(params.get("page") ?? "1"),
    pageSize: Number(params.get("pageSize") ?? "25"),
  };
}

export async function GET(request: NextRequest) {
  try {
    const result = await listDeals(parseListQuery(request));
    return jsonOk(result);
  } catch (error) {
    console.error("GET /api/deals failed:", error);
    return jsonError("Failed to fetch deals", 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as DealInput;
    const result = await createDeal(body);

    if (!result.success) {
      return jsonError("Validation failed", 400, result.errors);
    }

    return jsonOk({ data: result.data }, { status: 201 });
  } catch (error) {
    console.error("POST /api/deals failed:", error);
    return jsonError("Failed to create deal", 500);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();

    if (!body || typeof body !== "object" || !Array.isArray(body.ids)) {
      return jsonError("Invalid bulk update payload", 400);
    }

    const result = await bulkUpdateDeals(body);

    if (!result.success) {
      return jsonError("Bulk update failed", 400, result.errors);
    }

    return jsonOk({ data: result.data });
  } catch (error) {
    console.error("PATCH /api/deals failed:", error);
    return jsonError("Failed to bulk update deals", 500);
  }
}
