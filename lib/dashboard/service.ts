import prisma from "@/lib/prisma";

import {
  ACTIVE_PIPELINE_PROGRESS,
  CLOSED_DEAL_PROGRESS,
  DEAL_PROGRESS_LABELS,
  LOST_REASON_LABELS,
  WON_DEAL_PROGRESS,
} from "@/lib/deals/constants";
import { listUpcomingDeliveries } from "@/lib/deliveries/service";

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
  const staleCutoff = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

  const [
    openDeals,
    openDealsAgg,
    wonThisMonth,
    wonThisMonthAgg,
    wonLost90,
    pipelineGroups,
    topDeals,
    revenueByBrand,
    recentActivities,
    attentionDeals,
    wonDealsSixMonths,
    lostDealsSixMonths,
    supplierDealCount,
    inDeliveryCount,
    lostReasonGroups,
    overdueInquiryCount,
    upcomingInquiries,
    deliveriesWindow,
  ] = await Promise.all([
    prisma.deal.count({
      where: { progress: { notIn: CLOSED_DEAL_PROGRESS } },
    }),
    prisma.deal.aggregate({
      where: { progress: { notIn: CLOSED_DEAL_PROGRESS } },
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
          { progress: "no_response" },
        ],
        updatedAt: { gte: ninetyDaysAgo },
      },
      _count: true,
    }),
    prisma.deal.groupBy({
      by: ["progress"],
      where: { progress: { in: ACTIVE_PIPELINE_PROGRESS } },
      _count: true,
      _sum: { dealTotal: true },
    }),
    prisma.deal.findMany({
      where: { progress: { in: ACTIVE_PIPELINE_PROGRESS } },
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
      where: { progress: { in: ACTIVE_PIPELINE_PROGRESS } },
      _sum: { dealTotal: true },
      _count: true,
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
        OR: [
          { inquiryDate: { lt: now } },
          { inquiryDate: null, updatedAt: { lt: staleCutoff } },
        ],
      },
      orderBy: { updatedAt: "asc" },
      take: 5,
      select: {
        id: true,
        companyName: true,
        brand: true,
        progress: true,
        inquiryDate: true,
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
      where: { progress: "no_response", updatedAt: { gte: sixMonthsAgo } },
      select: { updatedAt: true },
    }),
    prisma.supplierPipelineItem.count({ where: { dealId: { not: null } } }),
    prisma.deal.count({
      where: { customerDeliveryStatus: "to_be_delivered" },
    }),
    prisma.deal.groupBy({
      by: ["lostReason"],
      where: { progress: "no_response", updatedAt: { gte: ninetyDaysAgo } },
      _count: true,
    }),
    prisma.deal.count({
      where: {
        progress: { in: ACTIVE_PIPELINE_PROGRESS },
        inquiryDate: { lt: now },
      },
    }),
    prisma.deal.findMany({
      where: {
        progress: { in: ACTIVE_PIPELINE_PROGRESS },
        inquiryDate: { gte: now, lte: fourteenDaysFromNow },
      },
      orderBy: { inquiryDate: "asc" },
      take: 8,
      select: {
        id: true,
        companyName: true,
        brand: true,
        progress: true,
        inquiryDate: true,
        dealTotal: true,
        currency: true,
      },
    }),
    listUpcomingDeliveries(14),
  ]);

  const wonCount = wonLost90
    .filter((g) => g.progress !== "no_response")
    .reduce((sum, g) => sum + g._count, 0);
  const lostCount = wonLost90.find((g) => g.progress === "no_response")?._count ?? 0;
  const winRate =
    wonCount + lostCount > 0
      ? Math.round((wonCount / (wonCount + lostCount)) * 100)
      : 0;

  const pipelineOrder = [...ACTIVE_PIPELINE_PROGRESS, "no_response"] as const;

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

  const upcomingDeliveries = deliveriesWindow.items.slice(0, 5);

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
      avgDealSize,
      activeSuppliers: supplierDealCount,
      needsAttention: attentionDeals.length,
      inDelivery: inDeliveryCount,
      won90d: wonCount,
      lost90d: lostCount,
      overdueInquiries: overdueInquiryCount,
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
      inquiryDate: deal.inquiryDate?.toISOString() ?? null,
      updatedAt: deal.updatedAt.toISOString(),
      reason: deal.inquiryDate ? "Overdue inquiry follow-up" : "No recent activity",
    })),
    upcomingInquiries: upcomingInquiries.map((deal) => ({
      id: deal.id,
      companyName: deal.companyName,
      brand: deal.brand,
      progress: deal.progress,
      inquiryDate: deal.inquiryDate?.toISOString() ?? null,
      dealTotal: Number(deal.dealTotal),
      currency: deal.currency,
      daysUntil: deal.inquiryDate
        ? Math.ceil(
            (deal.inquiryDate.getTime() - now.getTime()) / (24 * 60 * 60 * 1000),
          )
        : null,
    })),
    upcomingDeliveries: upcomingDeliveries.map((d) => ({
      id: d.id,
      companyName: d.companyName,
      brand: d.brand,
      expectedDeliveryDate: d.expectedDeliveryDate,
      progress: d.progress,
      dealTotal: d.dealTotal,
      currency: d.currency,
      etaLabel: d.etaLabel,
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
      deliveries:
        deliveriesWindow.summary.overdue + deliveriesWindow.summary.dueThisWeek,
      suppliers: supplierDealCount,
    },
  };
}

export async function getNavBadges() {
  const data = await getDashboardData();
  return data.navBadges;
}
