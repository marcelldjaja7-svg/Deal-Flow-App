import type { BacklogPriority, BacklogReason } from "@prisma/client";

import prisma from "@/lib/prisma";

export async function listBacklogItems() {
  const items = await prisma.backlogItem.findMany({
    where: { resolvedAt: null },
    orderBy: [{ priority: "desc" }, { followUpDate: "asc" }],
    include: {
      deal: {
        select: {
          id: true,
          companyName: true,
          pic: true,
          brand: true,
          progress: true,
          dealTotal: true,
          currency: true,
        },
      },
    },
  });

  const now = Date.now();

  return items.map((item) => ({
    id: item.id,
    dealId: item.dealId,
    reason: item.reason,
    priority: item.priority,
    notes: item.notes,
    followUpDate: item.followUpDate?.toISOString() ?? null,
    owner: item.owner,
    createdAt: item.createdAt.toISOString(),
    daysInBacklog: Math.floor(
      (now - item.createdAt.getTime()) / (24 * 60 * 60 * 1000),
    ),
    deal: {
      ...item.deal,
      dealTotal: Number(item.deal.dealTotal),
    },
  }));
}

export async function addToBacklog(input: {
  dealId: string;
  reason: BacklogReason;
  priority: BacklogPriority;
  notes?: string;
  followUpDate?: string;
  owner?: string;
}) {
  const deal = await prisma.deal.findUnique({ where: { id: input.dealId } });
  if (!deal) {
    return { success: false as const, errors: { general: "Deal not found" } };
  }

  const existing = await prisma.backlogItem.findUnique({
    where: { dealId: input.dealId },
  });
  if (existing && !existing.resolvedAt) {
    return { success: false as const, errors: { general: "Deal already in backlog" } };
  }

  await prisma.$transaction(async (tx) => {
    if (existing) {
      await tx.backlogItem.update({
        where: { id: existing.id },
        data: {
          reason: input.reason,
          priority: input.priority,
          notes: input.notes ?? null,
          followUpDate: input.followUpDate ? new Date(input.followUpDate) : null,
          owner: input.owner ?? null,
          resolvedAt: null,
          createdAt: new Date(),
        },
      });
    } else {
      await tx.backlogItem.create({
        data: {
          dealId: input.dealId,
          reason: input.reason,
          priority: input.priority,
          notes: input.notes ?? null,
          followUpDate: input.followUpDate ? new Date(input.followUpDate) : null,
          owner: input.owner ?? null,
        },
      });
    }
    await tx.deal.update({
      where: { id: input.dealId },
      data: { isBacklogged: true },
    });
    await tx.dealActivity.create({
      data: {
        dealId: input.dealId,
        actionType: "updated",
        fieldName: "backlog",
        newValue: "Added to backlog",
        actor: "system",
      },
    });
  });

  return { success: true as const };
}

export async function promoteFromBacklog(backlogId: string) {
  const item = await prisma.backlogItem.findUnique({ where: { id: backlogId } });
  if (!item || item.resolvedAt) {
    return { success: false as const, errors: { general: "Backlog item not found" } };
  }

  await prisma.$transaction(async (tx) => {
    await tx.backlogItem.update({
      where: { id: backlogId },
      data: { resolvedAt: new Date() },
    });
    await tx.deal.update({
      where: { id: item.dealId },
      data: { isBacklogged: false },
    });
    await tx.dealActivity.create({
      data: {
        dealId: item.dealId,
        actionType: "updated",
        fieldName: "backlog",
        newValue: "Promoted from backlog",
        actor: "system",
      },
    });
  });

  return { success: true as const };
}

export async function removeBacklogItem(backlogId: string) {
  const item = await prisma.backlogItem.findUnique({ where: { id: backlogId } });
  if (!item) {
    return { success: false as const, errors: { general: "Backlog item not found" } };
  }

  await prisma.$transaction(async (tx) => {
    await tx.backlogItem.delete({ where: { id: backlogId } });
    await tx.deal.update({
      where: { id: item.dealId },
      data: { isBacklogged: false },
    });
    await tx.dealActivity.create({
      data: {
        dealId: item.dealId,
        actionType: "updated",
        fieldName: "backlog",
        newValue: "Removed from backlog",
        actor: "system",
      },
    });
  });

  return { success: true as const };
}
