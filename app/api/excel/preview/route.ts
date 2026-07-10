import type { NextRequest } from "next/server";

import { jsonError } from "@/lib/api-response";
import {
  buildDefaultMapping,
  DEFAULT_DEAL_FIELD_OPTIONS,
  previewWorkbook,
} from "@/lib/excel/preview";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return jsonError("No file uploaded", 400);
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const sheets = previewWorkbook(buffer);

    const dealsSheet =
      sheets.find((s) => s.name.toLowerCase().includes("deal")) ?? sheets[0];

    return Response.json({
      sheets,
      fieldOptions: DEFAULT_DEAL_FIELD_OPTIONS,
      suggestedMapping: dealsSheet
        ? buildDefaultMapping(dealsSheet.headers)
        : {},
    });
  } catch (error) {
    console.error("POST /api/excel/preview failed:", error);
    return jsonError("Preview failed", 500);
  }
}
