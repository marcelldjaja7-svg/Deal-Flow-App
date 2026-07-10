import { jsonError, jsonOk } from "@/lib/api-response";
import { getReportPreview, sendPipelineReport } from "@/lib/email/service";

export async function GET() {
  try {
    const preview = await getReportPreview();
    return jsonOk(preview);
  } catch (error) {
    console.error("GET /api/reports/email failed:", error);
    return jsonError("Failed to build report preview", 500);
  }
}

export async function POST() {
  try {
    const result = await sendPipelineReport();
    if (!result.success) {
      return jsonError(result.error, 400);
    }
    return jsonOk({
      success: true,
      recipients: result.recipients,
      message: `Report sent to ${result.recipients.join(", ")}`,
    });
  } catch (error) {
    console.error("POST /api/reports/email failed:", error);
    return jsonError("Failed to send report email", 500);
  }
}
