import type { NextRequest } from "next/server";

import { jsonError } from "@/lib/api-response";
import {
  createProductMaster,
  deleteProductMaster,
  listProductMasterData,
  updateProductMaster,
} from "@/lib/products/service";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const result = await listProductMasterData({
      search: searchParams.get("search") ?? undefined,
      category: searchParams.get("category") ?? undefined,
      activeOnly: searchParams.get("activeOnly") === "true",
    });
    return Response.json(result);
  } catch (error) {
    console.error("GET /api/products failed:", error);
    return jsonError("Failed to load products", 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body.name?.trim() || !body.brand?.trim()) {
      return jsonError("Product name and brand are required", 400);
    }
    const product = await createProductMaster(body);
    return Response.json({ data: product }, { status: 201 });
  } catch (error) {
    console.error("POST /api/products failed:", error);
    return jsonError("Failed to create product", 500);
  }
}
