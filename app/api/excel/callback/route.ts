import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { applyMicrosoftTokens } from "@/lib/excel/cloud-sync";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const error = request.nextUrl.searchParams.get("error_description");
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";

  if (error || !code) {
    return NextResponse.redirect(
      `${appUrl}/settings?excel_error=${encodeURIComponent(error ?? "Authorization cancelled")}`,
    );
  }

  try {
    await applyMicrosoftTokens(code);
    return NextResponse.redirect(`${appUrl}/settings?excel_connected=1`);
  } catch (err) {
    const message = err instanceof Error ? err.message : "OAuth failed";
    return NextResponse.redirect(
      `${appUrl}/settings?excel_error=${encodeURIComponent(message)}`,
    );
  }
}
