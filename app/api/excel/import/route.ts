import type { NextRequest } from "next/server";

import { jsonError } from "@/lib/api-response";
import { importDealsFromBuffer } from "@/lib/excel/service";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return jsonError("No file uploaded", 400);
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const mappingRaw = formData.get("mapping");
    let dealsMapping: Record<string, string> | undefined;
    if (mappingRaw && typeof mappingRaw === "string") {
      try {
        dealsMapping = JSON.parse(mappingRaw) as Record<string, string>;
      } catch {
        return jsonError("Invalid mapping JSON", 400);
      }
    }

    const result = await importDealsFromBuffer(buffer, { dealsMapping });

    return Response.json(result);
  } catch (error) {
    console.error("POST /api/excel/import failed:", error);
    return jsonError("Import failed", 500);
  }
}
