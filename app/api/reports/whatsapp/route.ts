import { jsonError } from "@/lib/api-response";
import { getWhatsAppPreview, sendWhatsAppSummary } from "@/lib/whatsapp/service";

export async function GET() {
  try {
    const message = await getWhatsAppPreview();
    return Response.json({ message });
  } catch (error) {
    console.error("GET /api/reports/whatsapp failed:", error);
    return jsonError("Failed to generate preview", 500);
  }
}

export async function POST() {
  try {
    const result = await sendWhatsAppSummary();
    if (!result.success) {
      return jsonError(result.error, 400);
    }
    return Response.json({
      success: true,
      message: "WhatsApp summary sent.",
    });
  } catch (error) {
    console.error("POST /api/reports/whatsapp failed:", error);
    return jsonError("Failed to send WhatsApp summary", 500);
  }
}
