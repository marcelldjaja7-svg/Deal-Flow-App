import type { DealProgress, LostReason } from "@prisma/client";

import prisma from "@/lib/prisma";
import {
  ACTIVE_PIPELINE_PROGRESS,
  DEAL_PROGRESS_LABELS,
  LOST_REASON_LABELS,
  SUPPLIER_STATUS_LABELS,
  WON_DEAL_PROGRESS,
} from "@/lib/deals/constants";

const PIPELINE_STAGES: DealProgress[] = [
  ...ACTIVE_PIPELINE_PROGRESS,
  "delivered",
  "lost",
];

function daysBetween(start: Date, end: Date) {
  return Math.max(0, (end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000));
}

export async function getAnalyticsData(periodDays = 90) {
  const now = new Date();
  const periodStart = new Date(now.getTime() - periodDays * 24 * 60 * 60 * 1000);
  const stuckThresholdDays =
    (await prisma.notificationSettings.findFirst())?.supplierStuckThresholdDays ?? 7;
  const stuckCutoff = new Date(
    now.getTime() - stuckThresholdDays * 24 * 60 * 60 * 1000,
  );

  const [
    stageHistory,
    openByStage,
    lostReasonGroups,
    backlogItems,
    supplierItems,
    wonDeals,
    lostDeals,
  ] = await Promise.all([
    prisma.stageHistory.findMany({
      where: { exitedAt: { not: null }, enteredAt: { gte: periodStart } },
      select: { stage: true, enteredAt: true, exitedAt: true },
    }),
    prisma.deal.groupBy({
      by: ["progress"],
      where: {
        progress: { in: ACTIVE_PIPELINE_PROGRESS },
        isBacklogged: false,
      },
      _count: true,
      _sum: { dealTotal: true },
    }),
    prisma.deal.groupBy({
      by: ["lostReason"],
      where: {
        progress: "lost",
        lostReason: { not: null },
        updatedAt: { gte: periodStart },
      },
      _count: true,
    }),
    prisma.backlogItem.findMany({
      where: { resolvedAt: null },
      include: {
        deal: {
          select: { companyName: true, brand: true, dealTotal: true, currency: true },
        },
      },
    }),
    prisma.supplierPipelineItem.findMany({
      include: {
        deal: { select: { companyName: true } },
      },
    }),
    prisma.deal.count({
      where: {
        progress: { in: WON_DEAL_PROGRESS },
        wonDate: { gte: periodStart },
      },
    }),
    prisma.deal.count({
      where: { progress: "lost", updatedAt: { gte: periodStart } },
    }),
  ]);

  const velocityByStage = PIPELINE_STAGES.map((stage) => {
    const records = stageHistory.filter((r) => r.stage === stage && r.exitedAt);
    const totalDays = records.reduce(
      (sum, r) => sum + daysBetween(r.enteredAt, r.exitedAt!),
      0,
    );
    const avgDays =
      records.length > 0 ? Math.round(totalDays / records.length) : 0;
    return {
      stage,
      label: DEAL_PROGRESS_LABELS[stage],
      avgDays,
      sampleSize: records.length,
    };
  });

  const bottleneck = [...velocityByStage]
    .filter((s) => s.sampleSize > 0)
    .sort((a, b) => b.avgDays - a.avgDays)[0] ?? null;

  const funnel = PIPELINE_STAGES.map((stage) => {
    const row = openByStage.find((g) => g.progress === stage);
    return {
      stage,
      label: DEAL_PROGRESS_LABELS[stage],
      count: row?._count ?? 0,
      value: Number(row?._sum.dealTotal ?? 0),
    };
  });

  const winLoss = {
    won: wonDeals,
    lost: lostDeals,
    winRate:
      wonDeals + lostDeals > 0
        ? Math.round((wonDeals / (wonDeals + lostDeals)) * 100)
        : 0,
    lostReasons: lostReasonGroups.map((g) => ({
      reason: g.lostReason as LostReason,
      label: LOST_REASON_LABELS[g.lostReason as LostReason],
      count: g._count,
    })),
  };

  const backlogAging = backlogItems
    .map((item) => ({
      id: item.id,
      companyName: item.deal.companyName,
      brand: item.deal.brand,
      reason: item.reason,
      priority: item.priority,
      daysInBacklog: Math.floor(daysBetween(item.createdAt, now)),
      dealTotal: Number(item.deal.dealTotal),
      currency: item.deal.currency,
    }))
    .sort((a, b) => b.daysInBacklog - a.daysInBacklog);

  const agingBuckets = [
    { label: "0–7 days", count: 0 },
    { label: "8–14 days", count: 0 },
    { label: "15–30 days", count: 0 },
    { label: "30+ days", count: 0 },
  ];
  for (const item of backlogAging) {
    if (item.daysInBacklog <= 7) agingBuckets[0].count++;
    else if (item.daysInBacklog <= 14) agingBuckets[1].count++;
    else if (item.daysInBacklog <= 30) agingBuckets[2].count++;
    else agingBuckets[3].count++;
  }

  const supplierMap = new Map<
    string,
    {
      supplierName: string;
      totalItems: number;
      delivered: number;
      onTime: number;
      quoteTurnaroundDays: number[];
      quoteSamples: number;
      stuckCount: number;
    }
  >();

  for (const item of supplierItems) {
    const key = item.supplierName.trim();
    const entry = supplierMap.get(key) ?? {
      supplierName: key,
      totalItems: 0,
      delivered: 0,
      onTime: 0,
      quoteTurnaroundDays: [],
      quoteSamples: 0,
      stuckCount: 0,
    };
    entry.totalItems++;

    if (item.status === "delivered") {
      entry.delivered++;
      if (
        item.expectedDeliveryDate &&
        item.actualDeliveryDate &&
        item.actualDeliveryDate <= item.expectedDeliveryDate
      ) {
        entry.onTime++;
      }
    }

    if (
      item.quoteReceivedDate &&
      item.createdAt &&
      item.status !== "waiting_quote"
    ) {
      entry.quoteTurnaroundDays.push(
        daysBetween(item.createdAt, item.quoteReceivedDate),
      );
      entry.quoteSamples++;
    }

    if (
      item.status !== "delivered" &&
      item.updatedAt < stuckCutoff
    ) {
      entry.stuckCount++;
    }

    supplierMap.set(key, entry);
  }

  const supplierScorecard = [...supplierMap.values()]
    .map((s) => ({
      supplierName: s.supplierName,
      totalItems: s.totalItems,
      delivered: s.delivered,
      onTimePercent:
        s.delivered > 0 ? Math.round((s.onTime / s.delivered) * 100) : null,
      avgQuoteDays:
        s.quoteTurnaroundDays.length > 0
          ? Math.round(
              s.quoteTurnaroundDays.reduce((a, b) => a + b, 0) /
                s.quoteTurnaroundDays.length,
            )
          : null,
      stuckCount: s.stuckCount,
    }))
    .sort((a, b) => b.totalItems - a.totalItems)
    .slice(0, 20);

  const stuckSuppliers = supplierItems
    .filter(
      (item) =>
        item.status !== "delivered" && item.updatedAt < stuckCutoff,
    )
    .map((item) => ({
      id: item.id,
      supplierName: item.supplierName,
      itemDescription: item.itemDescription,
      status: item.status,
      statusLabel: SUPPLIER_STATUS_LABELS[item.status],
      dealCompany: item.deal?.companyName ?? null,
      daysInStatus: Math.floor(daysBetween(item.updatedAt, now)),
    }))
    .sort((a, b) => b.daysInStatus - a.daysInStatus)
    .slice(0, 15);

  return {
    periodDays,
    generatedAt: now.toISOString(),
    pipelineVelocity: velocityByStage,
    bottleneck,
    funnel,
    winLoss,
    backlogAging,
    agingBuckets,
    supplierScorecard,
    stuckSuppliers,
    stuckThresholdDays,
  };
}
