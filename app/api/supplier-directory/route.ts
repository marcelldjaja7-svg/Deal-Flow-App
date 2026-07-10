import type { NextRequest } from "next/server";
import { SupplierStatus } from "@prisma/client";

import { jsonError, jsonOk } from "@/lib/api-response";
import {
  createSupplierMaster,
  listSupplierMasters,
} from "@/lib/supplier-masters/service";

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const progress = params.get("progress");
    const items = await listSupplierMasters({
      search: params.get("search") ?? undefined,
      progress:
        progress &&
        Object.values(SupplierStatus).includes(progress as SupplierStatus)
          ? (progress as SupplierStatus)
          : undefined,
    });
    return jsonOk({ data: items });
  } catch (error) {
    console.error("GET /api/supplier-directory failed:", error);
    return jsonError("Failed to load supplier information", 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = await createSupplierMaster(body);
    if (!result.success) {
      return jsonError("Validation failed", 400, result.errors);
    }
    return jsonOk({ data: result.data }, { status: 201 });
  } catch (error) {
    console.error("POST /api/supplier-directory failed:", error);
    return jsonError("Failed to create supplier", 500);
  }
}
