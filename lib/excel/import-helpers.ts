import type {
  BacklogPriority,
  BacklogReason,
  DealProgress,
  DealStatus,
  SupplierStatus,
} from "@prisma/client";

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
  quoting: "quoting",
  quote: "quoting",
  negotiation: "negotiation",
  negotiating: "negotiation",
  orderreceived: "order_received",
  order: "order_received",
  won: "won",
  indelivery: "in_delivery",
  delivering: "in_delivery",
  completed: "completed",
  done: "completed",
  lost: "lost",
  cancelled: "lost",
};

export function mapProgress(value: string): DealProgress {
  const key = value.toLowerCase().trim().replace(/[\s_-]+/g, "");
  return PROGRESS_MAP[key] ?? "inquiry";
}

const STATUS_MAP: Record<string, DealStatus> = {
  open: "open",
  won: "won",
  lost: "lost",
};

export function mapDealStatus(value: string): DealStatus {
  const key = value.toLowerCase().trim();
  return STATUS_MAP[key] ?? "open";
}

const SUPPLIER_STATUS_MAP: Record<string, SupplierStatus> = {
  waitingquote: "waiting_quote",
  waitingforquote: "waiting_quote",
  quote: "waiting_quote",
  poissued: "po_issued",
  po: "po_issued",
  ondelivery: "on_delivery",
  delivery: "on_delivery",
  delivered: "delivered",
};

export function mapSupplierStatus(value: string): SupplierStatus {
  const key = value.toLowerCase().trim().replace(/[\s_-]+/g, "");
  return SUPPLIER_STATUS_MAP[key] ?? "waiting_quote";
}

const BACKLOG_REASON_MAP: Record<string, BacklogReason> = {
  waitingquote: "waiting_quote",
  internalapproval: "internal_approval",
  supplierdelay: "supplier_delay",
  customerhold: "customer_hold",
  budgetpending: "budget_pending",
  other: "other",
};

export function mapBacklogReason(value: string): BacklogReason {
  const key = value.toLowerCase().trim().replace(/[\s_-]+/g, "");
  return BACKLOG_REASON_MAP[key] ?? "other";
}

const BACKLOG_PRIORITY_MAP: Record<string, BacklogPriority> = {
  low: "low",
  medium: "medium",
  high: "high",
  critical: "critical",
};

export function mapBacklogPriority(value: string): BacklogPriority {
  const key = value.toLowerCase().trim();
  return BACKLOG_PRIORITY_MAP[key] ?? "medium";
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
