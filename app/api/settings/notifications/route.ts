import type { NextRequest } from "next/server";

import { jsonError, jsonOk } from "@/lib/api-response";
import {
  getNotificationSettings,
  updateNotificationSettings,
} from "@/lib/email/service";

export async function GET() {
  try {
    const settings = await getNotificationSettings();
    return jsonOk({ data: settings });
  } catch (error) {
    console.error("GET /api/settings/notifications failed:", error);
    return jsonError("Failed to load notification settings", 500);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const settings = await updateNotificationSettings(body);
    return jsonOk({ data: settings });
  } catch (error) {
    console.error("PATCH /api/settings/notifications failed:", error);
    return jsonError("Failed to update notification settings", 500);
  }
}
