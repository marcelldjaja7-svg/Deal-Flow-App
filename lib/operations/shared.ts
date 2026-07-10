import prisma from "@/lib/prisma";

export async function countSupplierPipelineRows() {
  return prisma.supplierPipelineItem.count({
    where: { dealId: { not: null } },
  });
}

export async function countActiveDeliveryDeals() {
  return prisma.deal.count({
    where: {
      progress: "po_received",
      customerDeliveryStatus: { not: "delivered" },
    },
  });
}
