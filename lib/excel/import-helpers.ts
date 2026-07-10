import type { CustomerDeliveryStatus, DealProgress } from "@prisma/client";

export type ImportError = { row: number; sheet: string; message: string };

export type SheetImportResult = {
  created: number;
  updated: number;
  errors: ImportError[];
};

export function normalizeSheetName(name: string) {
  return name.trim().toLowerCase().replace(/[\s_-]+/g, "");
}

export function findSheet(
  sheetNames: string[],
  aliases: string[],
): string | undefined {
  const normalizedAliases = new Set(aliases.map(normalizeSheetName));
  return sheetNames.find((name) =>
    normalizedAliases.has(normalizeSheetName(name)),
  );
}

export function getRowValue(
  row: Record<string, string>,
  keys: string[],
): string {
  for (const key of keys) {
    const direct = row[key]?.trim();
    if (direct) return direct;
    const match = Object.entries(row).find(
      ([header]) => header.trim().toLowerCase() === key.toLowerCase(),
    );
    if (match?.[1]?.trim()) return match[1].trim();
  }
  return "";
}

export function parseNumber(value: string | undefined): number | null {
  if (!value?.trim()) return null;
  const cleaned = value.replace(/[,$\s]/g, "");
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function parseDate(value: string | undefined): Date | null {
  if (!value?.trim()) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

const PROGRESS_MAP: Record<string, DealProgress> = {
  inquiry: "inquiry",
  new: "inquiry",
  lead: "inquiry",
  quote: "quote",
  quoting: "quote",
  negotiation: "quote",
  negotiating: "quote",
  poreceived: "po_received",
  po: "po_received",
  orderreceived: "po_received",
  order: "po_received",
  won: "po_received",
  ondelivery: "po_received",
  indelivery: "po_received",
  delivering: "po_received",
  delivered: "po_received",
  completed: "done",
  done: "done",
  noresponse: "no_response",
  lost: "no_response",
  cancelled: "no_response",
};

export function mapProgress(value: string): DealProgress {
  const key = value.toLowerCase().trim().replace(/[\s_-]+/g, "");
  return PROGRESS_MAP[key] ?? "inquiry";
}

const CUSTOMER_DELIVERY_STATUS_MAP: Record<string, CustomerDeliveryStatus> = {
  preparingitem: "preparing_item",
  preparing: "preparing_item",
  tobedelivered: "to_be_delivered",
  waitingforwarehouse: "to_be_delivered",
  warehouse: "to_be_delivered",
  ondelivery: "to_be_delivered",
  indelivery: "to_be_delivered",
  delivered: "delivered",
  completed: "delivered",
};

export function mapCustomerDeliveryStatus(value: string): CustomerDeliveryStatus | null {
  const key = value.toLowerCase().trim().replace(/[\s_-]+/g, "");
  return CUSTOMER_DELIVERY_STATUS_MAP[key] ?? null;
}

export function emptyResult(): SheetImportResult {
  return { created: 0, updated: 0, errors: [] };
}

export function mergeResults(
  ...results: SheetImportResult[]
): SheetImportResult {
  return results.reduce(
    (acc, result) => ({
      created: acc.created + result.created,
      updated: acc.updated + result.updated,
      errors: [...acc.errors, ...result.errors],
    }),
    emptyResult(),
  );
}
