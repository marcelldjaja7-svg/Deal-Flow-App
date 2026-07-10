import type { SupplierStatus } from "@prisma/client";

export type ProcurementState = "none" | "in_progress" | "complete";

export const PROCUREMENT_STATE_LABELS: Record<ProcurementState, string> = {
  none: "No suppliers",
  in_progress: "Procurement in progress",
  complete: "Procurement complete",
};

const IN_PROGRESS_STATUSES: SupplierStatus[] = [
  "waiting_quote",
  "po_issued",
  "on_delivery",
];

export function deriveProcurementState(
  supplierItems: { status: SupplierStatus }[],
): ProcurementState {
  if (supplierItems.length === 0) return "none";

  const allDelivered = supplierItems.every((item) => item.status === "delivered");
  if (allDelivered) return "complete";

  const anyActive = supplierItems.some((item) =>
    IN_PROGRESS_STATUSES.includes(item.status),
  );
  if (anyActive || supplierItems.some((item) => item.status === "delivered")) {
    return "in_progress";
  }

  return "in_progress";
}

export function deriveProcurementLabel(
  supplierItems: { status: SupplierStatus }[],
): string {
  return PROCUREMENT_STATE_LABELS[deriveProcurementState(supplierItems)];
}
