import type { DealProgress, LostReason } from "@prisma/client";

import prisma from "@/lib/prisma";
import {
  ACTIVE_PIPELINE_PROGRESS,
  DEAL_PROGRESS_LABELS,
  LOST_REASON_LABELS,
  WON_DEAL_PROGRESS,
} from "@/lib/deals/constants";

const PIPELINE_STAGES: DealProgress[] = [
  ...ACTIVE_PIPELINE_PROGRESS,
  "no_response",
  "done",
];

function daysBetween(start: Date, end: Date) {
  return Math.max(0, (end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000));
}

export async function getAnalyticsData(periodDays = 90) {
  const now = new Date();
  const periodStart = new Date(now.getTime() - periodDays * 24 * 60 * 60 * 1000);

  const [stageHistory, openByStage, lostReasonGroups, supplierItems, wonDeals, lostDeals] =
    await Promise.all([
      prisma.stageHistory.findMany({
        where: { exitedAt: { not: null }, enteredAt: { gte: periodStart } },
        select: { stage: true, enteredAt: true, exitedAt: true },
      }),
      prisma.deal.groupBy({
        by: ["progress"],
        where: { progress: { in: ACTIVE_PIPELINE_PROGRESS } },
        _count: true,
        _sum: { dealTotal: true },
      }),
      prisma.deal.groupBy({
        by: ["lostReason"],
        where: {
          progress: "no_response",
          lostReason: { not: null },
          updatedAt: { gte: periodStart },
        },
        _count: true,
      }),
      prisma.supplierPipelineItem.findMany({
        include: { deal: { select: { companyName: true, progress: true } } },
      }),
      prisma.deal.count({
        where: {
          progress: { in: WON_DEAL_PROGRESS },
          wonDate: { gte: periodStart },
        },
      }),
      prisma.deal.count({
        where: { progress: "no_response", updatedAt: { gte: periodStart } },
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

  const supplierMap = new Map<
    string,
    { supplierName: string; totalItems: number; linkedDeals: Set<string> }
  >();

  for (const item of supplierItems) {
    const key = item.supplierName.trim();
    const entry = supplierMap.get(key) ?? {
      supplierName: key,
      totalItems: 0,
      linkedDeals: new Set<string>(),
    };
    entry.totalItems++;
    if (item.dealId) entry.linkedDeals.add(item.dealId);
    supplierMap.set(key, entry);
  }

  const supplierScorecard = [...supplierMap.values()]
    .map((s) => ({
      supplierName: s.supplierName,
      totalItems: s.totalItems,
      linkedDeals: s.linkedDeals.size,
    }))
    .sort((a, b) => b.totalItems - a.totalItems)
    .slice(0, 20);

  return {
    periodDays,
    generatedAt: now.toISOString(),
    pipelineVelocity: velocityByStage,
    bottleneck,
    funnel,
    winLoss,
    supplierScorecard,
  };
}
