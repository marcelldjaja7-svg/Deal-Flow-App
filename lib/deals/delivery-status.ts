import type { DealProgress } from "@prisma/client";

export const DELIVERY_STATUS_LABELS = {
  pending: "Pending",
  scheduled: "Scheduled",
  in_delivery: "In Delivery",
  delivered: "Delivered",
  overdue: "Overdue",
  not_applicable: "N/A",
} as const;

export type DeliveryStatusKey = keyof typeof DELIVERY_STATUS_LABELS;

export function deriveDeliveryStatus(input: {
  progress: DealProgress;
  deliveryEnd: Date | string | null;
}) {
  const now = new Date();
  const deliveryEnd =
    input.deliveryEnd instanceof Date
      ? input.deliveryEnd
      : input.deliveryEnd
        ? new Date(input.deliveryEnd)
        : null;

  if (input.progress === "lost") return "not_applicable" as const;
  if (input.progress === "delivered") return "delivered" as const;

  if (deliveryEnd && deliveryEnd < now) {
    return "overdue" as const;
  }

  if (input.progress === "on_delivery") return "in_delivery" as const;

  if (
    deliveryEnd &&
    deliveryEnd >= now &&
    ["order_received", "on_delivery"].includes(input.progress)
  ) {
    return "scheduled" as const;
  }

  if (input.progress === "order_received") {
    return "scheduled" as const;
  }

  return "pending" as const;
}

export function getDeliveryStatusLabel(input: {
  progress: DealProgress;
  deliveryEnd: Date | string | null;
}) {
  return DELIVERY_STATUS_LABELS[deriveDeliveryStatus(input)];
}
