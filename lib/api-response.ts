import { NextResponse } from "next/server";

export function jsonOk<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

export function jsonError(
  message: string,
  status = 400,
  errors?: Record<string, string>,
) {
  return NextResponse.json({ error: message, errors }, { status });
}
