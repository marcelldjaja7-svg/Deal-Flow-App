import { exportDealsToBuffer } from "@/lib/excel/service";

export async function GET() {
  try {
    const buffer = await exportDealsToBuffer();
    const date = new Date().toISOString().slice(0, 10);

    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="deals-export-${date}.xlsx"`,
      },
    });
  } catch (error) {
    console.error("GET /api/excel/export failed:", error);
    return Response.json({ error: "Export failed" }, { status: 500 });
  }
}
