import type { CustomerDeliveryStatus } from "@prisma/client";

import { CUSTOMER_DELIVERY_STATUS_LABELS } from "./constants";

export function getCustomerDeliveryStatusLabel(
  status: CustomerDeliveryStatus | null | undefined,
): string {
  if (!status) return "—";
  return CUSTOMER_DELIVERY_STATUS_LABELS[status];
}

export function calculateEtaDays(expectedDeliveryDate: Date | string | null): number | null {
  if (!expectedDeliveryDate) return null;

  const target =
    expectedDeliveryDate instanceof Date
      ? expectedDeliveryDate
      : new Date(expectedDeliveryDate);

  if (Number.isNaN(target.getTime())) return null;

  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const targetStart = new Date(target.getFullYear(), target.getMonth(), target.getDate());

  return Math.ceil(
    (targetStart.getTime() - todayStart.getTime()) / (24 * 60 * 60 * 1000),
  );
}

export function formatEtaLabel(etaDays: number | null): string {
  if (etaDays === null) return "—";
  if (etaDays < 0) return `${Math.abs(etaDays)}d overdue`;
  if (etaDays === 0) return "Today";
  return `${etaDays}d`;
}
