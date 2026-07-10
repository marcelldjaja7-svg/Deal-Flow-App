import type { NextRequest } from "next/server";

import { jsonError, jsonOk } from "@/lib/api-response";
import { listUpcomingDeliveries } from "@/lib/deliveries/service";

export async function GET(request: NextRequest) {
  try {
    const windowDays = Number(request.nextUrl.searchParams.get("window") ?? "14");
    const data = await listUpcomingDeliveries(windowDays);
    return jsonOk(data);
  } catch (error) {
    console.error("GET /api/deliveries failed:", error);
    return jsonError("Failed to load deliveries", 500);
  }
}
