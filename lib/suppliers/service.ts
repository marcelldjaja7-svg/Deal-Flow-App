import prisma from "@/lib/prisma";
import { deriveProcurementState } from "@/lib/deals/procurement";
import {
  DEFAULT_SUPPLIER_STUCK_DAYS,
  getStuckCutoffDate,
  getSupplierStatusCounts,
  isSupplierItemStuck,
} from "@/lib/operations/shared";

export async function listSupplierPipeline(filters?: {
  status?: string;
  supplier?: string;
  search?: string;
  stuckDays?: number;
}) {
  const where: Record<string, unknown> = {};

  if (filters?.status) where.status = filters.status;
  if (filters?.supplier) {
    where.supplierName = { contains: filters.supplier };
  }
  if (filters?.search) {
    where.OR = [
      { supplierName: { contains: filters.search } },
      { itemDescription: { contains: filters.search } },
    ];
  }

  const stuckDays = filters?.stuckDays ?? DEFAULT_SUPPLIER_STUCK_DAYS;
  const stuckCutoff = getStuckCutoffDate(stuckDays);

  const items = await prisma.supplierPipelineItem.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    include: {
      deal: {
        select: {
          id: true,
          companyName: true,
          progress: true,
          isBacklogged: true,
          deliveryEnd: true,
          supplierItems: { select: { status: true } },
        },
      },
      supplierMaster: { select: { id: true, companyName: true } },
    },
  });

  const now = Date.now();
  const statusCounts = await getSupplierStatusCounts();

  return {
    items: items.map((item) => {
      const deal = item.deal;
      const procurementState = deal
        ? deriveProcurementState(deal.supplierItems)
        : null;

      return {
        id: item.id,
        dealId: item.dealId,
        dealCompany: deal?.companyName ?? null,
        dealProgress: deal?.progress ?? null,
        dealIsBacklogged: deal?.isBacklogged ?? false,
        dealDeliveryEnd: deal?.deliveryEnd?.toISOString() ?? null,
        procurementState,
        supplierMasterId: item.supplierMasterId,
        supplierDirectoryName: item.supplierMaster?.companyName ?? null,
        supplierName: item.supplierName,
        itemDescription: item.itemDescription,
        status: item.status,
        poNumber: item.poNumber,
        expectedDeliveryDate: item.expectedDeliveryDate?.toISOString() ?? null,
        actualDeliveryDate: item.actualDeliveryDate?.toISOString() ?? null,
        daysInStatus: Math.floor(
          (now - item.updatedAt.getTime()) / (24 * 60 * 60 * 1000),
        ),
        isStuck: isSupplierItemStuck(item, stuckCutoff),
        updatedAt: item.updatedAt.toISOString(),
      };
    }),
    statusCounts,
  };
}
