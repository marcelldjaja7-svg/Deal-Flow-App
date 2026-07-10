import type { NextRequest } from "next/server";

import { getLocalNetworkInfo } from "@/lib/network/local-url";

export async function GET(request: NextRequest) {
  const port = Number(request.nextUrl.searchParams.get("port") ?? "3000");
  const info = getLocalNetworkInfo(Number.isFinite(port) ? port : 3000);

  return Response.json({
    data: info,
    instructions: info.phoneUrls.length
      ? "Open any phone URL below on a device connected to the same Wi‑Fi network."
      : "No local network IP detected. Use localhost on this machine, or check your network connection.",
  });
}
