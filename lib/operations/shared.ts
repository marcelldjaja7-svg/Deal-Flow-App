import type { SupplierStatus } from "@prisma/client";

import prisma from "@/lib/prisma";
import { SUPPLIER_STATUS_LABELS } from "@/lib/deals/constants";

export const DEFAULT_SUPPLIER_STUCK_DAYS = 7;

export const SUPPLIER_PIPELINE_STATUSES: SupplierStatus[] = [
  "waiting_quote",
  "po_issued",
  "on_delivery",
  "delivered",
];

export function getStuckCutoffDate(stuckDays = DEFAULT_SUPPLIER_STUCK_DAYS) {
  return new Date(Date.now() - stuckDays * 24 * 60 * 60 * 1000);
}

export function isSupplierItemStuck(
  item: { status: SupplierStatus; updatedAt: Date },
  stuckCutoff: Date,
) {
  return item.status !== "delivered" && item.updatedAt < stuckCutoff;
}

export async function getSupplierStatusCounts() {
  const groups = await prisma.supplierPipelineItem.groupBy({
    by: ["status"],
    _count: true,
  });

  return Object.fromEntries(
    SUPPLIER_PIPELINE_STATUSES.map((status) => [
      status,
      groups.find((g) => g.status === status)?._count ?? 0,
    ]),
  ) as Record<SupplierStatus, number>;
}

export async function getSupplierStatusBreakdown() {
  const counts = await getSupplierStatusCounts();
  return SUPPLIER_PIPELINE_STATUSES.map((status) => ({
    status,
    label: SUPPLIER_STATUS_LABELS[status],
    count: counts[status] ?? 0,
  }));
}

export async function countStuckSupplierItems(stuckDays = DEFAULT_SUPPLIER_STUCK_DAYS) {
  const stuckCutoff = getStuckCutoffDate(stuckDays);
  return prisma.supplierPipelineItem.count({
    where: {
      status: { not: "delivered" },
      updatedAt: { lt: stuckCutoff },
    },
  });
}
