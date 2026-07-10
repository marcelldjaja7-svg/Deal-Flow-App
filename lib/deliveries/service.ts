import prisma from "@/lib/prisma";
import {
  calculateEtaDays,
  formatEtaLabel,
  getCustomerDeliveryStatusLabel,
} from "@/lib/deals/delivery-status";

export type DeliverySeverity =
  | "overdue"
  | "due_this_week"
  | "due_next_week"
  | "due_this_month";

const dealSelect = {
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
    orderBy: { sortOrder: "asc" as const },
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
};

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function endOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
}

function getSeverity(
  expectedDeliveryDate: Date,
  today: Date,
  weekEnd: Date,
  nextWeekEnd: Date,
  monthEnd: Date,
): DeliverySeverity {
  const day = startOfDay(expectedDeliveryDate);
  if (day < today) return "overdue";
  if (day <= weekEnd) return "due_this_week";
  if (day <= nextWeekEnd) return "due_next_week";
  if (day <= monthEnd) return "due_this_month";
  return "due_this_month";
}

export async function listUpcomingDeliveries(windowDays = 14) {
  const now = new Date();
  const today = startOfDay(now);
  const windowEnd = new Date(today.getTime() + windowDays * 24 * 60 * 60 * 1000);
  const weekEnd = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
  const nextWeekEnd = new Date(today.getTime() + 14 * 24 * 60 * 60 * 1000);
  const monthEnd = endOfMonth(today);

  const [tableDeals, overviewDeals] = await Promise.all([
    prisma.deal.findMany({
      where: {
        progress: "po_received",
        expectedDeliveryDate: { not: null, lte: windowEnd },
        customerDeliveryStatus: { not: "delivered" },
      },
      orderBy: { expectedDeliveryDate: "asc" },
      select: dealSelect,
    }),
    prisma.deal.findMany({
      where: {
        progress: "po_received",
        expectedDeliveryDate: { not: null },
      },
      select: {
        expectedDeliveryDate: true,
        customerDeliveryStatus: true,
      },
    }),
  ]);

  const items = tableDeals.map((deal) => {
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
      severity: getSeverity(end, today, weekEnd, nextWeekEnd, monthEnd),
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

  const activeOverview = overviewDeals.filter(
    (deal) => deal.customerDeliveryStatus !== "delivered",
  );

  const summary = {
    overdue: activeOverview.filter((deal) => {
      const day = startOfDay(deal.expectedDeliveryDate!);
      return day < today;
    }).length,
    dueThisWeek: activeOverview.filter((deal) => {
      const day = startOfDay(deal.expectedDeliveryDate!);
      return day >= today && day <= weekEnd;
    }).length,
    dueNextWeek: activeOverview.filter((deal) => {
      const day = startOfDay(deal.expectedDeliveryDate!);
      return day > weekEnd && day <= nextWeekEnd;
    }).length,
    dueThisMonth: activeOverview.filter((deal) => {
      const day = startOfDay(deal.expectedDeliveryDate!);
      return day > nextWeekEnd && day <= monthEnd;
    }).length,
    preparingItem: overviewDeals.filter(
      (deal) => deal.customerDeliveryStatus === "preparing_item",
    ).length,
    toBeDelivered: overviewDeals.filter(
      (deal) => deal.customerDeliveryStatus === "to_be_delivered",
    ).length,
    delivered: overviewDeals.filter(
      (deal) => deal.customerDeliveryStatus === "delivered",
    ).length,
  };

  return { items, summary, windowDays };
}
