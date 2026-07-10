import prisma from "@/lib/prisma";

import { DEAL_PROGRESS_LABELS } from "@/lib/deals/constants";

export async function getDashboardData() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
  const fourteenDaysFromNow = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

  const [
    openDeals,
    openDealsAgg,
    wonThisMonth,
    wonThisMonthAgg,
    wonLost90,
    backlogCount,
    pipelineGroups,
    upcomingDeliveries,
    backlogHighlights,
    stuckSuppliers,
  ] = await Promise.all([
    prisma.deal.count({ where: { status: "open", isBacklogged: false } }),
    prisma.deal.aggregate({
      where: { status: "open", isBacklogged: false },
      _sum: { dealTotal: true },
    }),
    prisma.deal.count({
      where: { status: "won", wonDate: { gte: monthStart } },
    }),
    prisma.deal.aggregate({
      where: { status: "won", wonDate: { gte: monthStart } },
      _sum: { dealTotal: true },
    }),
    prisma.deal.groupBy({
      by: ["status"],
      where: {
        status: { in: ["won", "lost"] },
        updatedAt: { gte: ninetyDaysAgo },
      },
      _count: true,
    }),
    prisma.backlogItem.count({ where: { resolvedAt: null } }),
    prisma.deal.groupBy({
      by: ["progress"],
      where: { status: "open", isBacklogged: false },
      _count: true,
      _sum: { dealTotal: true },
    }),
    prisma.deal.findMany({
      where: {
        status: "won",
        deliveryEnd: { lte: fourteenDaysFromNow },
        progress: { notIn: ["completed", "lost"] },
      },
      orderBy: { deliveryEnd: "asc" },
      take: 5,
      select: {
        id: true,
        companyName: true,
        brand: true,
        deliveryEnd: true,
        progress: true,
        dealTotal: true,
        currency: true,
      },
    }),
    prisma.backlogItem.findMany({
      where: { resolvedAt: null },
      orderBy: [{ priority: "desc" }, { followUpDate: "asc" }],
      take: 5,
      include: {
        deal: {
          select: { id: true, companyName: true, brand: true },
        },
      },
    }),
    prisma.supplierPipelineItem.count({
      where: {
        status: { not: "delivered" },
        updatedAt: { lt: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) },
      },
    }),
  ]);

  const wonCount =
    wonLost90.find((g) => g.status === "won")?._count ?? 0;
  const lostCount =
    wonLost90.find((g) => g.status === "lost")?._count ?? 0;
  const winRate =
    wonCount + lostCount > 0
      ? Math.round((wonCount / (wonCount + lostCount)) * 100)
      : 0;

  const pipelineOrder = [
    "inquiry",
    "quoting",
    "negotiation",
    "order_received",
    "won",
    "in_delivery",
    "completed",
  ] as const;

  const pipelineFunnel = pipelineOrder
    .map((stage) => {
      const group = pipelineGroups.find((g) => g.progress === stage);
      return {
        stage,
        label: DEAL_PROGRESS_LABELS[stage],
        count: group?._count ?? 0,
        value: Number(group?._sum.dealTotal ?? 0),
      };
    })
    .filter((s) => s.count > 0);

  const overdueDeliveries = await prisma.deal.count({
    where: {
      status: "won",
      deliveryEnd: { lt: now },
      progress: { notIn: ["completed", "lost"] },
    },
  });

  const dueThisWeek = await prisma.deal.count({
    where: {
      status: "won",
      deliveryEnd: { gte: now, lte: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000) },
      progress: { notIn: ["completed", "lost"] },
    },
  });

  return {
    kpis: {
      openDeals: {
        count: openDeals,
        value: Number(openDealsAgg._sum.dealTotal ?? 0),
      },
      wonThisMonth: {
        count: wonThisMonth,
        value: Number(wonThisMonthAgg._sum.dealTotal ?? 0),
      },
      winRate,
      backlogCount,
    },
    pipelineFunnel,
    upcomingDeliveries: upcomingDeliveries.map((d) => ({
      id: d.id,
      companyName: d.companyName,
      brand: d.brand,
      deliveryEnd: d.deliveryEnd?.toISOString() ?? null,
      progress: d.progress,
      dealTotal: Number(d.dealTotal),
      currency: d.currency,
      daysRemaining: d.deliveryEnd
        ? Math.ceil((d.deliveryEnd.getTime() - now.getTime()) / (24 * 60 * 60 * 1000))
        : null,
    })),
    backlogHighlights: backlogHighlights.map((b) => ({
      id: b.id,
      dealId: b.dealId,
      companyName: b.deal.companyName,
      brand: b.deal.brand,
      reason: b.reason,
      priority: b.priority,
      followUpDate: b.followUpDate?.toISOString() ?? null,
    })),
    navBadges: {
      deliveries: overdueDeliveries + dueThisWeek,
      backlog: backlogCount,
      suppliers: stuckSuppliers,
    },
  };
}

export async function getNavBadges() {
  const data = await getDashboardData();
  return data.navBadges;
}
