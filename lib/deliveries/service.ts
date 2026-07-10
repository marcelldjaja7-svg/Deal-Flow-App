import prisma from "@/lib/prisma";
import { DELIVERY_TRACKED_PROGRESS } from "@/lib/deals/constants";
import {
  calculateEtaDays,
  formatEtaLabel,
  getCustomerDeliveryStatusLabel,
} from "@/lib/deals/delivery-status";

export type DeliverySeverity = "overdue" | "due_this_week" | "due_next_week";

export async function listUpcomingDeliveries(windowDays = 14) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const windowEnd = new Date(today.getTime() + windowDays * 24 * 60 * 60 * 1000);
  const weekEnd = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);

  const deals = await prisma.deal.findMany({
    where: {
      progress: { in: DELIVERY_TRACKED_PROGRESS },
      expectedDeliveryDate: { not: null, lte: windowEnd },
      customerDeliveryStatus: { not: "delivered" },
    },
    orderBy: { expectedDeliveryDate: "asc" },
    select: {
      id: true,
      companyName: true,
      brand: true,
      pic: true,
      contactTel: true,
      contactEmail: true,
      location: true,
      inquiry: true,
      progress: true,
      customerDeliveryStatus: true,
      expectedDeliveryDate: true,
      deliveryStart: true,
      deliveryEnd: true,
      deliveryNotes: true,
      poNumber: true,
      poDate: true,
      dealTotal: true,
      currency: true,
      lineItems: {
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          brand: true,
          itemName: true,
          qty: true,
          amount: true,
          totalAmount: true,
        },
      },
      supplierItems: {
        select: {
          supplierName: true,
          category: true,
        },
      },
    },
  });

  const getSeverity = (expectedDeliveryDate: Date): DeliverySeverity => {
    if (expectedDeliveryDate < today) return "overdue";
    if (expectedDeliveryDate <= weekEnd) return "due_this_week";
    return "due_next_week";
  };

  const items = deals.map((deal) => {
    const end = deal.expectedDeliveryDate!;
    const etaDays = calculateEtaDays(end);

    return {
      id: deal.id,
      companyName: deal.companyName,
      brand: deal.brand,
      pic: deal.pic,
      contactTel: deal.contactTel,
      contactEmail: deal.contactEmail,
      location: deal.location,
      inquiry: deal.inquiry,
      progress: deal.progress,
      customerDeliveryStatus: deal.customerDeliveryStatus,
      deliveryStatusLabel: getCustomerDeliveryStatusLabel(deal.customerDeliveryStatus),
      expectedDeliveryDate: end.toISOString(),
      deliveryStart: deal.deliveryStart?.toISOString() ?? null,
      deliveryEnd: deal.deliveryEnd?.toISOString() ?? null,
      deliveryNotes: deal.deliveryNotes,
      poNumber: deal.poNumber,
      poDate: deal.poDate?.toISOString() ?? null,
      dealTotal: Number(deal.dealTotal),
      currency: deal.currency,
      etaDays,
      etaLabel: formatEtaLabel(etaDays),
      daysRemaining: etaDays ?? 0,
      severity: getSeverity(end),
      lineItems: deal.lineItems.map((item) => ({
        id: item.id,
        brand: item.brand,
        itemName: item.itemName,
        qty: Number(item.qty),
        amount: Number(item.amount),
        totalAmount: Number(item.totalAmount),
      })),
      suppliers: deal.supplierItems.map((item) => ({
        supplierName: item.supplierName,
        category: item.category,
      })),
    };
  });

  const summary = {
    overdue: items.filter((i) => i.severity === "overdue").length,
    dueThisWeek: items.filter((i) => i.severity === "due_this_week").length,
    dueNextWeek: items.filter((i) => i.severity === "due_next_week").length,
    inTransit: items.filter((i) => i.customerDeliveryStatus === "on_delivery").length,
  };

  return { items, summary, windowDays };
}
