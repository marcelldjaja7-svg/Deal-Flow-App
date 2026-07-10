import type { BacklogPriority, BacklogReason, Prisma } from "@prisma/client";

import { assertBacklogConsistency } from "@/lib/backlog/consistency";
import { deriveProcurementState } from "@/lib/deals/procurement";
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
          deliveryEnd: true,
          isBacklogged: true,
          supplierItems: { select: { status: true } },
        },
      },
    },
  });

  const now = Date.now();

  return items.map((item) => {
    const { supplierItems, deliveryEnd, dealTotal, ...dealFields } = item.deal;
    return {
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
        ...dealFields,
        dealTotal: Number(dealTotal),
        deliveryEnd: deliveryEnd?.toISOString() ?? null,
        procurementState: deriveProcurementState(supplierItems),
        waitingSupplierCount: supplierItems.filter(
          (s) => s.status === "waiting_quote",
        ).length,
      },
    };
  });
}

type BacklogUpsertInput = {
  dealId: string;
  reason: BacklogReason;
  priority: BacklogPriority;
  notes?: string | null;
  followUpDate?: string | Date | null;
  owner?: string | null;
};

/** Single write path for backlog membership — sets isBacklogged in the same transaction. */
export async function upsertBacklogForDeal(
  input: BacklogUpsertInput,
  options?: { tx?: Prisma.TransactionClient; logActivity?: boolean },
) {
  const run = async (tx: Prisma.TransactionClient) => {
    const existing = await tx.backlogItem.findUnique({
      where: { dealId: input.dealId },
    });

    const followUpDate =
      input.followUpDate === undefined || input.followUpDate === null
        ? null
        : input.followUpDate instanceof Date
          ? input.followUpDate
          : new Date(input.followUpDate);

    if (existing) {
      await tx.backlogItem.update({
        where: { id: existing.id },
        data: {
          reason: input.reason,
          priority: input.priority,
          notes: input.notes ?? null,
          followUpDate,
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
          followUpDate,
          owner: input.owner ?? null,
        },
      });
    }

    await tx.deal.update({
      where: { id: input.dealId },
      data: { isBacklogged: true },
    });

    if (options?.logActivity !== false) {
      await tx.dealActivity.create({
        data: {
          dealId: input.dealId,
          actionType: "updated",
          fieldName: "backlog",
          newValue: "Added to backlog",
          actor: "system",
        },
      });
    }
  };

  if (options?.tx) {
    await run(options.tx);
  } else {
    await prisma.$transaction(run);
    await assertBacklogConsistency(input.dealId);
  }
}

export async function addToBacklog(input: BacklogUpsertInput) {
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

  await upsertBacklogForDeal(input);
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

  await assertBacklogConsistency(item.dealId);
  return { success: true as const, dealId: item.dealId };
}

export async function promoteFromBacklogByDealId(dealId: string) {
  const item = await prisma.backlogItem.findFirst({
    where: { dealId, resolvedAt: null },
  });
  if (!item) {
    return { success: false as const, errors: { general: "Deal is not in backlog" } };
  }
  return promoteFromBacklog(item.id);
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

  await assertBacklogConsistency(item.dealId);
  return { success: true as const };
}

export async function getActiveBacklogForDeal(dealId: string) {
  return prisma.backlogItem.findFirst({
    where: { dealId, resolvedAt: null },
  });
}
