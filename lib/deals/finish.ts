import prisma from "@/lib/prisma";

import { canMarkDealFinished } from "./finish-utils";
import { getDealById, updateDeal } from "./service";

export { canMarkDealFinished, dealListItemCanFinish, isDealFinished } from "./finish-utils";

export async function setDealFinished(id: string, finished: boolean) {
  const existing = await prisma.deal.findUnique({ where: { id } });
  if (!existing) {
    return { success: false as const, errors: { general: "Deal not found" } };
  }

  if (finished) {
    if (!canMarkDealFinished(existing.poDate, existing.expectedDeliveryDate)) {
      return {
        success: false as const,
        errors: {
          general:
            "Cannot mark finished: expected delivery date must be after PO date.",
        },
      };
    }

    return updateDeal(id, {
      progress: "done",
      customerDeliveryStatus: "delivered",
      wonDate:
        existing.wonDate?.toISOString() ??
        existing.poDate?.toISOString() ??
        new Date().toISOString(),
    });
  }

  if (existing.progress !== "done") {
    const deal = await getDealById(id);
    if (!deal) {
      return { success: false as const, errors: { general: "Deal not found" } };
    }
    return { success: true as const, data: deal };
  }

  return updateDeal(id, {
    progress: "po_received",
    customerDeliveryStatus: "to_be_delivered",
  });
}
