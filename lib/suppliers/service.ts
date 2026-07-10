import prisma from "@/lib/prisma";

export async function listSupplierPipeline(filters?: {
  status?: string;
  supplier?: string;
  search?: string;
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

  const items = await prisma.supplierPipelineItem.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    include: {
      deal: {
        select: { id: true, companyName: true },
      },
    },
  });

  const now = Date.now();
  const stuckThreshold = 7 * 24 * 60 * 60 * 1000;

  const statusCounts = await prisma.supplierPipelineItem.groupBy({
    by: ["status"],
    _count: true,
  });

  return {
    items: items.map((item) => ({
      id: item.id,
      dealId: item.dealId,
      dealCompany: item.deal?.companyName ?? null,
      supplierName: item.supplierName,
      itemDescription: item.itemDescription,
      status: item.status,
      poNumber: item.poNumber,
      expectedDeliveryDate: item.expectedDeliveryDate?.toISOString() ?? null,
      actualDeliveryDate: item.actualDeliveryDate?.toISOString() ?? null,
      daysInStatus: Math.floor(
        (now - item.updatedAt.getTime()) / (24 * 60 * 60 * 1000),
      ),
      isStuck:
        item.status !== "delivered" &&
        now - item.updatedAt.getTime() > stuckThreshold,
      updatedAt: item.updatedAt.toISOString(),
    })),
    statusCounts: Object.fromEntries(
      statusCounts.map((s) => [s.status, s._count]),
    ),
  };
}
