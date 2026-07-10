import prisma from "@/lib/prisma";

import {
  ACTIVE_PIPELINE_PROGRESS,
  CLOSED_DEAL_PROGRESS,
  DEAL_PROGRESS_LABELS,
  LOST_REASON_LABELS,
  SUPPLIER_STATUS_LABELS,
  WON_DEAL_PROGRESS,
} from "@/lib/deals/constants";

function monthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(date: Date) {
  return date.toLocaleString("en-US", { month: "short" });
}

function buildLastSixMonths(now: Date) {
  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
    return { key: monthKey(date), label: monthLabel(date), date };
  });
}

export async function getDashboardData() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
  const fourteenDaysFromNow = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const stuckCutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const staleCutoff = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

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
    stuckSuppliersCount,
    topDeals,
    revenueByBrand,
    supplierStatusGroups,
    stuckSupplierItems,
    recentActivities,
    attentionDeals,
    wonDealsSixMonths,
    lostDealsSixMonths,
    activeSupplierCount,
    inDeliveryCount,
    lostReasonGroups,
    overdueNextActionCount,
    upcomingFollowUps,
  ] = await Promise.all([
    prisma.deal.count({
      where: {
        progress: { notIn: CLOSED_DEAL_PROGRESS },
        isBacklogged: false,
      },
    }),
    prisma.deal.aggregate({
      where: {
        progress: { notIn: CLOSED_DEAL_PROGRESS },
        isBacklogged: false,
      },
      _sum: { dealTotal: true },
      _avg: { dealTotal: true },
    }),
    prisma.deal.count({
      where: {
        progress: { in: WON_DEAL_PROGRESS },
        wonDate: { gte: monthStart },
      },
    }),
    prisma.deal.aggregate({
      where: {
        progress: { in: WON_DEAL_PROGRESS },
        wonDate: { gte: monthStart },
      },
      _sum: { dealTotal: true },
    }),
    prisma.deal.groupBy({
      by: ["progress"],
      where: {
        OR: [
          { progress: { in: WON_DEAL_PROGRESS } },
          { progress: "lost" },
        ],
        updatedAt: { gte: ninetyDaysAgo },
      },
      _count: true,
    }),
    prisma.backlogItem.count({ where: { resolvedAt: null } }),
    prisma.deal.groupBy({
      by: ["progress"],
      where: {
        progress: { in: ACTIVE_PIPELINE_PROGRESS },
        isBacklogged: false,
      },
      _count: true,
      _sum: { dealTotal: true },
    }),
    prisma.deal.findMany({
      where: {
        progress: { in: ["order_received", "on_delivery"] },
        deliveryEnd: { lte: fourteenDaysFromNow },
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
        updatedAt: { lt: stuckCutoff },
      },
    }),
    prisma.deal.findMany({
      where: {
        progress: { in: ACTIVE_PIPELINE_PROGRESS },
        isBacklogged: false,
      },
      orderBy: { dealTotal: "desc" },
      take: 5,
      select: {
        id: true,
        companyName: true,
        brand: true,
        progress: true,
        dealTotal: true,
        currency: true,
        updatedAt: true,
      },
    }),
    prisma.deal.groupBy({
      by: ["brand"],
      where: {
        progress: { in: ACTIVE_PIPELINE_PROGRESS },
        isBacklogged: false,
      },
      _sum: { dealTotal: true },
      _count: true,
    }),
    prisma.supplierPipelineItem.groupBy({
      by: ["status"],
      _count: true,
    }),
    prisma.supplierPipelineItem.findMany({
      where: {
        status: { not: "delivered" },
        updatedAt: { lt: stuckCutoff },
      },
      orderBy: { updatedAt: "asc" },
      take: 5,
      include: {
        deal: { select: { id: true, companyName: true } },
      },
    }),
    prisma.dealActivity.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: {
        deal: { select: { id: true, companyName: true } },
      },
    }),
    prisma.deal.findMany({
      where: {
        progress: { in: ACTIVE_PIPELINE_PROGRESS },
        isBacklogged: false,
        OR: [
          { nextActionDate: { lt: now } },
          {
            nextActionDate: null,
            updatedAt: { lt: staleCutoff },
          },
        ],
      },
      orderBy: { updatedAt: "asc" },
      take: 5,
      select: {
        id: true,
        companyName: true,
        brand: true,
        progress: true,
        nextActionDate: true,
        updatedAt: true,
        dealTotal: true,
        currency: true,
      },
    }),
    prisma.deal.findMany({
      where: {
        progress: { in: WON_DEAL_PROGRESS },
        wonDate: { gte: sixMonthsAgo },
      },
      select: { wonDate: true },
    }),
    prisma.deal.findMany({
      where: { progress: "lost", updatedAt: { gte: sixMonthsAgo } },
      select: { updatedAt: true },
    }),
    prisma.supplierPipelineItem.count({
      where: { status: { not: "delivered" } },
    }),
    prisma.deal.count({
      where: { progress: "on_delivery" },
    }),
    prisma.deal.groupBy({
      by: ["lostReason"],
      where: { progress: "lost", updatedAt: { gte: ninetyDaysAgo } },
      _count: true,
    }),
    prisma.deal.count({
      where: {
        progress: { in: ACTIVE_PIPELINE_PROGRESS },
        isBacklogged: false,
        nextActionDate: { lt: now },
      },
    }),
    prisma.deal.findMany({
      where: {
        progress: { in: ACTIVE_PIPELINE_PROGRESS },
        isBacklogged: false,
        nextActionDate: { gte: now, lte: fourteenDaysFromNow },
      },
      orderBy: { nextActionDate: "asc" },
      take: 8,
      select: {
        id: true,
        companyName: true,
        brand: true,
        progress: true,
        nextActionDate: true,
        nextActionNote: true,
        dealTotal: true,
        currency: true,
      },
    }),
  ]);

  const wonCount = wonLost90
    .filter((g) => g.progress !== "lost")
    .reduce((sum, g) => sum + g._count, 0);
  const lostCount = wonLost90.find((g) => g.progress === "lost")?._count ?? 0;
  const winRate =
    wonCount + lostCount > 0
      ? Math.round((wonCount / (wonCount + lostCount)) * 100)
      : 0;

  const pipelineOrder = [...ACTIVE_PIPELINE_PROGRESS] as const;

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
      progress: { in: ["order_received", "on_delivery"] },
      deliveryEnd: { lt: now },
    },
  });

  const dueThisWeek = await prisma.deal.count({
    where: {
      progress: { in: ["order_received", "on_delivery"] },
      deliveryEnd: {
        gte: now,
        lte: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
      },
    },
  });

  const months = buildLastSixMonths(now);
  const wonByMonth = new Map<string, number>();
  const lostByMonth = new Map<string, number>();

  for (const deal of wonDealsSixMonths) {
    if (!deal.wonDate) continue;
    const key = monthKey(deal.wonDate);
    wonByMonth.set(key, (wonByMonth.get(key) ?? 0) + 1);
  }

  for (const deal of lostDealsSixMonths) {
    const key = monthKey(deal.updatedAt);
    lostByMonth.set(key, (lostByMonth.get(key) ?? 0) + 1);
  }

  const wonLostTrend = months.map((month) => ({
    label: month.label,
    won: wonByMonth.get(month.key) ?? 0,
    lost: lostByMonth.get(month.key) ?? 0,
  }));

  const trendMax = Math.max(
    ...wonLostTrend.map((month) => Math.max(month.won, month.lost)),
    1,
  );

  const brandBreakdown = revenueByBrand
    .map((group) => ({
      brand: group.brand?.trim() || "Unspecified",
      count: group._count,
      value: Number(group._sum.dealTotal ?? 0),
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);

  const brandMax = Math.max(...brandBreakdown.map((b) => b.value), 1);

  const supplierBreakdown = (
    ["waiting_quote", "po_issued", "on_delivery", "delivered"] as const
  ).map((status) => {
    const group = supplierStatusGroups.find((g) => g.status === status);
    return {
      status,
      label: SUPPLIER_STATUS_LABELS[status],
      count: group?._count ?? 0,
    };
  });

  const lostReasonBreakdown = lostReasonGroups
    .filter((group) => group.lostReason)
    .map((group) => ({
      reason: group.lostReason!,
      label: LOST_REASON_LABELS[group.lostReason!],
      count: group._count,
    }))
    .sort((a, b) => b.count - a.count);

  const openPipelineValue = Number(openDealsAgg._sum.dealTotal ?? 0);
  const avgDealSize =
    openDeals > 0 ? Math.round(Number(openDealsAgg._avg.dealTotal ?? 0)) : 0;

  return {
    kpis: {
      openDeals: { count: openDeals, value: openPipelineValue },
      wonThisMonth: {
        count: wonThisMonth,
        value: Number(wonThisMonthAgg._sum.dealTotal ?? 0),
      },
      winRate,
      backlogCount,
      avgDealSize,
      activeSuppliers: activeSupplierCount,
      needsAttention: attentionDeals.length,
      inDelivery: inDeliveryCount,
      won90d: wonCount,
      lost90d: lostCount,
      overdueActions: overdueNextActionCount,
    },
    pipelineFunnel,
    pipelineFunnelMax: Math.max(
      ...pipelineFunnel.map((stage) => stage.value),
      1,
    ),
    brandBreakdown,
    brandMax,
    wonLostTrend,
    trendMax,
    supplierBreakdown,
    lostReasonBreakdown,
    topDeals: topDeals.map((deal) => ({
      id: deal.id,
      companyName: deal.companyName,
      brand: deal.brand,
      progress: deal.progress,
      dealTotal: Number(deal.dealTotal),
      currency: deal.currency,
      updatedAt: deal.updatedAt.toISOString(),
    })),
    needsAttention: attentionDeals.map((deal) => ({
      id: deal.id,
      companyName: deal.companyName,
      brand: deal.brand,
      progress: deal.progress,
      dealTotal: Number(deal.dealTotal),
      currency: deal.currency,
      nextActionDate: deal.nextActionDate?.toISOString() ?? null,
      updatedAt: deal.updatedAt.toISOString(),
      reason: deal.nextActionDate
        ? "Overdue follow-up"
        : "No recent activity",
    })),
    upcomingFollowUps: upcomingFollowUps.map((deal) => ({
      id: deal.id,
      companyName: deal.companyName,
      brand: deal.brand,
      progress: deal.progress,
      nextActionDate: deal.nextActionDate?.toISOString() ?? null,
      nextActionNote: deal.nextActionNote,
      dealTotal: Number(deal.dealTotal),
      currency: deal.currency,
      daysUntil: deal.nextActionDate
        ? Math.ceil(
            (deal.nextActionDate.getTime() - now.getTime()) /
              (24 * 60 * 60 * 1000),
          )
        : null,
    })),
    upcomingDeliveries: upcomingDeliveries.map((d) => ({
      id: d.id,
      companyName: d.companyName,
      brand: d.brand,
      deliveryEnd: d.deliveryEnd?.toISOString() ?? null,
      progress: d.progress,
      dealTotal: Number(d.dealTotal),
      currency: d.currency,
      daysRemaining: d.deliveryEnd
        ? Math.ceil(
            (d.deliveryEnd.getTime() - now.getTime()) / (24 * 60 * 60 * 1000),
          )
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
    stuckSuppliers: stuckSupplierItems.map((item) => ({
      id: item.id,
      supplierName: item.supplierName,
      itemDescription: item.itemDescription,
      status: item.status,
      dealId: item.dealId,
      dealCompany: item.deal?.companyName ?? null,
      daysInStatus: Math.floor(
        (now.getTime() - item.updatedAt.getTime()) / (24 * 60 * 60 * 1000),
      ),
    })),
    recentActivity: recentActivities.map((activity) => ({
      id: activity.id,
      dealId: activity.dealId,
      companyName: activity.deal.companyName,
      actionType: activity.actionType,
      fieldName: activity.fieldName,
      oldValue: activity.oldValue,
      newValue: activity.newValue,
      createdAt: activity.createdAt.toISOString(),
    })),
    navBadges: {
      deliveries: overdueDeliveries + dueThisWeek,
      backlog: backlogCount,
      suppliers: stuckSuppliersCount,
    },
  };
}

export async function getNavBadges() {
  const data = await getDashboardData();
  return data.navBadges;
}
