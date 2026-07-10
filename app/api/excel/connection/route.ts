import type { NextRequest } from "next/server";

import { jsonError } from "@/lib/api-response";
import { getExcelConnectionStatus, saveExcelConnection } from "@/lib/excel/cloud-sync";
import { getMicrosoftAuthUrl } from "@/lib/excel/microsoft-graph";

export async function GET() {
  try {
    const status = await getExcelConnectionStatus();
    return Response.json(status);
  } catch (error) {
    console.error("GET /api/excel/connection failed:", error);
    return jsonError("Failed to load Excel connection", 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body.workbookUrl?.trim()) {
      return jsonError("workbookUrl is required", 400);
    }

    await saveExcelConnection({
      workbookUrl: body.workbookUrl.trim(),
      worksheetName: body.worksheetName,
    });

    let authUrl: string | null = null;
    try {
      authUrl = getMicrosoftAuthUrl("deal-flow-excel");
    } catch {
      authUrl = null;
    }

    return Response.json({
      success: true,
      authUrl,
      message: authUrl
        ? "Workbook saved. Complete Microsoft sign-in to enable sync."
        : "Workbook saved. Configure Microsoft OAuth env vars to enable cloud sync.",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to save connection";
    return jsonError(message, 400);
  }
}
