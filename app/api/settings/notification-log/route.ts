import { listNotificationLogs } from "@/lib/notifications/log";

export async function GET() {
  try {
    const logs = await listNotificationLogs();
    return Response.json({ data: logs });
  } catch (error) {
    console.error("GET /api/settings/notification-log failed:", error);
    return Response.json({ error: "Failed to load logs" }, { status: 500 });
  }
}
