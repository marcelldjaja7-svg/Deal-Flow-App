import prisma from "@/lib/prisma";
import { DELIVERY_REQUIRED_PROGRESS } from "@/lib/deals/constants";

export type DeliverySeverity = "overdue" | "due_this_week" | "due_next_week";

export async function listUpcomingDeliveries(windowDays = 14) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const windowEnd = new Date(today.getTime() + windowDays * 24 * 60 * 60 * 1000);
  const weekEnd = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
  const nextWeekEnd = new Date(today.getTime() + 14 * 24 * 60 * 60 * 1000);

  const deals = await prisma.deal.findMany({
    where: {
      deliveryEnd: { not: null, lte: windowEnd },
      progress: {
        in: DELIVERY_REQUIRED_PROGRESS.filter((p) => p !== "delivered"),
      },
    },
    orderBy: { deliveryEnd: "asc" },
    select: {
      id: true,
      companyName: true,
      brand: true,
      pic: true,
      deliveryStart: true,
      deliveryEnd: true,
      progress: true,
      dealTotal: true,
      currency: true,
    },
  });

  const getSeverity = (deliveryEnd: Date): DeliverySeverity => {
    if (deliveryEnd < today) return "overdue";
    if (deliveryEnd <= weekEnd) return "due_this_week";
    return "due_next_week";
  };

  const items = deals.map((deal) => {
    const end = deal.deliveryEnd!;
    const daysRemaining = Math.ceil(
      (end.getTime() - today.getTime()) / (24 * 60 * 60 * 1000),
    );
    return {
      id: deal.id,
      companyName: deal.companyName,
      brand: deal.brand,
      pic: deal.pic,
      deliveryStart: deal.deliveryStart?.toISOString() ?? null,
      deliveryEnd: end.toISOString(),
      progress: deal.progress,
      dealTotal: Number(deal.dealTotal),
      currency: deal.currency,
      daysRemaining,
      severity: getSeverity(end),
    };
  });

  const summary = {
    overdue: items.filter((i) => i.severity === "overdue").length,
    dueThisWeek: items.filter((i) => i.severity === "due_this_week").length,
    dueNextWeek: items.filter((i) => i.severity === "due_next_week").length,
  };

  return { items, summary, windowDays };
}
