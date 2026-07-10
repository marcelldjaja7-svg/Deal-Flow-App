import { jsonError, jsonOk } from "@/lib/api-response";
import { getDashboardData } from "@/lib/dashboard/service";

export async function GET() {
  try {
    const data = await getDashboardData();
    return jsonOk(data);
  } catch (error) {
    console.error("GET /api/dashboard failed:", error);
    return jsonError("Failed to load dashboard", 500);
  }
}
