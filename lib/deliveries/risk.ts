import type { SupplierStatus } from "@prisma/client";

const STUCK_THRESHOLD_MS = 7 * 24 * 60 * 60 * 1000;

export type SupplierRiskReason = "eta_after_deadline" | "stuck";

export type SupplierRiskItem = {
  id: string;
  supplierName: string;
  itemDescription: string;
  status: SupplierStatus;
  reason: SupplierRiskReason;
};

type SupplierRiskInput = {
  id: string;
  supplierName: string;
  itemDescription: string;
  status: SupplierStatus;
  expectedDeliveryDate: Date | null;
  updatedAt: Date;
};

export function isSupplierAtRisk(
  item: Pick<SupplierRiskInput, "status" | "expectedDeliveryDate" | "updatedAt">,
  dealDeliveryEnd: Date,
  stuckCutoff: Date = new Date(Date.now() - STUCK_THRESHOLD_MS),
): boolean {
  if (item.status === "delivered") return false;
  if (
    item.expectedDeliveryDate &&
    item.expectedDeliveryDate > dealDeliveryEnd
  ) {
    return true;
  }
  return item.updatedAt < stuckCutoff;
}

export function assessSupplierRisk(
  item: SupplierRiskInput,
  dealDeliveryEnd: Date,
  stuckCutoff: Date = new Date(Date.now() - STUCK_THRESHOLD_MS),
): SupplierRiskItem | null {
  if (item.status === "delivered") return null;

  if (
    item.expectedDeliveryDate &&
    item.expectedDeliveryDate > dealDeliveryEnd
  ) {
    return {
      id: item.id,
      supplierName: item.supplierName,
      itemDescription: item.itemDescription,
      status: item.status,
      reason: "eta_after_deadline",
    };
  }

  if (item.updatedAt < stuckCutoff) {
    return {
      id: item.id,
      supplierName: item.supplierName,
      itemDescription: item.itemDescription,
      status: item.status,
      reason: "stuck",
    };
  }

  return null;
}
