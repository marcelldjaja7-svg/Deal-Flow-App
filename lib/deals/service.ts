import type { Deal, DealProgress, Prisma } from "@prisma/client";

import prisma from "@/lib/prisma";

import { DEFAULT_DEAL_SORT, SORTABLE_DEAL_FIELDS } from "./constants";
import { getDealDetail } from "./detail-service";
import { serializeDeal } from "./serialize";
import type {
  BulkUpdateDealsInput,
  DealInput,
  DealListQuery,
  DealListResponse,
} from "./types";
import { validateBulkUpdateInput, validateDealInput } from "./validation";

function toDate(value: string | null | undefined) {
  if (!value) return null;
  return new Date(value);
}

async function logActivity(
  dealId: string,
  actionType: "created" | "updated" | "status_change",
  fieldName?: string,
  oldValue?: string | null,
  newValue?: string | null,
) {
  await prisma.dealActivity.create({
    data: {
      dealId,
      actionType,
      fieldName,
      oldValue: oldValue ?? null,
      newValue: newValue ?? null,
      actor: "system",
    },
  });
}

async function handleProgressChange(
  tx: Prisma.TransactionClient,
  dealId: string,
  oldProgress: DealProgress,
  newProgress: DealProgress,
) {
  if (oldProgress === newProgress) return;

  await tx.stageHistory.updateMany({
    where: { dealId, exitedAt: null },
    data: { exitedAt: new Date() },
  });

  await tx.stageHistory.create({
    data: {
      dealId,
      stage: newProgress,
      enteredAt: new Date(),
    },
  });

  await tx.dealActivity.create({
    data: {
      dealId,
      actionType: "status_change",
      fieldName: "progress",
      oldValue: oldProgress,
      newValue: newProgress,
      actor: "system",
    },
  });
}

function buildDealData(input: DealInput): Prisma.DealUncheckedCreateInput {
  const status = input.status ?? "open";

  return {
    companyName: input.companyName,
    pic: input.pic,
    contactTel: input.contactTel,
    contactEmail: input.contactEmail,
    location: input.location,
    inquiry: input.inquiry,
    brand: input.brand,
    progress: input.progress ?? "inquiry",
    status,
    wonDate:
      status === "won"
        ? toDate(input.wonDate) ?? new Date()
        : toDate(input.wonDate),
    lostReason: status === "lost" ? input.lostReason ?? null : input.lostReason ?? null,
    deliveryStart: toDate(input.deliveryStart),
    deliveryEnd: toDate(input.deliveryEnd),
    deliveryNotes: input.deliveryNotes,
    poNumber: input.poNumber?.trim() || null,
    currency: input.currency ?? "USD",
    nextActionDate: toDate(input.nextActionDate),
    nextActionNote: input.nextActionNote,
    tags: input.tags ?? [],
    notes: input.notes,
    ...(input.dealTotal !== undefined ? { dealTotal: input.dealTotal } : {}),
  };
}

export async function listDeals(query: DealListQuery): Promise<DealListResponse> {
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, query.pageSize ?? 25));
  const sortField = SORTABLE_DEAL_FIELDS.includes(query.sort ?? DEFAULT_DEAL_SORT)
    ? (query.sort ?? DEFAULT_DEAL_SORT)
    : DEFAULT_DEAL_SORT;
  const order = query.order === "asc" ? "asc" : "desc";

  const where: Prisma.DealWhereInput = {};

  if (!query.includeBacklogged) {
    where.isBacklogged = false;
  }
  if (query.progress) {
    where.progress = query.progress;
  }
  if (query.status) {
    where.status = query.status;
  }
  if (query.search?.trim()) {
    const search = query.search.trim();
    where.OR = [
      { companyName: { contains: search } },
      { pic: { contains: search } },
      { brand: { contains: search } },
      { inquiry: { contains: search } },
    ];
  }

  const [total, deals] = await Promise.all([
    prisma.deal.count({ where }),
    prisma.deal.findMany({
      where,
      orderBy: { [sortField]: order },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        lineItems: {
          orderBy: { sortOrder: "asc" },
          select: {
            id: true,
            brand: true,
            itemName: true,
            qty: true,
            amount: true,
            totalAmount: true,
            unitPrice: true,
          },
        },
        supplierItems: {
          select: { poNumber: true },
        },
      },
    }),
  ]);

  return {
    data: deals.map((deal) =>
      serializeDeal(deal, {
        lineItems: deal.lineItems,
        supplierItems: deal.supplierItems,
      }),
    ),
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
}

export async function getDealById(id: string) {
  return getDealDetail(id);
}

export async function createDeal(input: DealInput) {
  const validation = validateDealInput(input);
  if (!validation.success) {
    return { success: false as const, errors: validation.errors };
  }

  const data = buildDealData(validation.data);

  const deal = await prisma.$transaction(async (tx) => {
    const created = await tx.deal.create({ data });

    await tx.dealActivity.create({
      data: {
        dealId: created.id,
        actionType: "created",
        actor: "system",
      },
    });

    await tx.stageHistory.create({
      data: {
        dealId: created.id,
        stage: created.progress,
        enteredAt: new Date(),
      },
    });

    return created;
  });

  return { success: true as const, data: serializeDeal(deal) };
}

export async function updateDeal(id: string, input: Partial<DealInput>) {
  const existing = await prisma.deal.findUnique({ where: { id } });
  if (!existing) {
    return { success: false as const, errors: { general: "Deal not found" } };
  }

  const merged: DealInput = {
    companyName: input.companyName ?? existing.companyName,
    pic: input.pic ?? existing.pic,
    contactTel: input.contactTel !== undefined ? input.contactTel : existing.contactTel,
    contactEmail:
      input.contactEmail !== undefined ? input.contactEmail : existing.contactEmail,
    location: input.location !== undefined ? input.location : existing.location,
    inquiry: input.inquiry !== undefined ? input.inquiry : existing.inquiry,
    brand: input.brand !== undefined ? input.brand : existing.brand,
    progress: input.progress ?? existing.progress,
    status: input.status ?? existing.status,
    wonDate:
      input.wonDate !== undefined
        ? input.wonDate
        : existing.wonDate?.toISOString() ?? null,
    lostReason:
      input.lostReason !== undefined ? input.lostReason : existing.lostReason,
    deliveryStart:
      input.deliveryStart !== undefined
        ? input.deliveryStart
        : existing.deliveryStart?.toISOString() ?? null,
    deliveryEnd:
      input.deliveryEnd !== undefined
        ? input.deliveryEnd
        : existing.deliveryEnd?.toISOString() ?? null,
    deliveryNotes:
      input.deliveryNotes !== undefined ? input.deliveryNotes : existing.deliveryNotes,
    poNumber:
      input.poNumber !== undefined ? input.poNumber : existing.poNumber,
    dealTotal:
      input.dealTotal !== undefined ? input.dealTotal : Number(existing.dealTotal),
    currency: input.currency ?? existing.currency,
    nextActionDate:
      input.nextActionDate !== undefined
        ? input.nextActionDate
        : existing.nextActionDate?.toISOString() ?? null,
    nextActionNote:
      input.nextActionNote !== undefined
        ? input.nextActionNote
        : existing.nextActionNote,
    tags:
      input.tags ??
      (Array.isArray(existing.tags)
        ? existing.tags.filter((tag): tag is string => typeof tag === "string")
        : []),
    notes: input.notes !== undefined ? input.notes : existing.notes,
  };

  const validation = validateDealInput(merged, { isUpdate: true });
  if (!validation.success) {
    return { success: false as const, errors: validation.errors };
  }

  const data = buildDealData(validation.data);

  const deal = await prisma.$transaction(async (tx) => {
    const updated = await tx.deal.update({
      where: { id },
      data,
    });

    if (existing.progress !== updated.progress) {
      await handleProgressChange(tx, id, existing.progress, updated.progress);
    } else {
      await tx.dealActivity.create({
        data: {
          dealId: id,
          actionType: "updated",
          actor: "system",
        },
      });
    }

    return updated;
  });

  return { success: true as const, data: serializeDeal(deal) };
}

export async function deleteDeal(id: string) {
  const existing = await prisma.deal.findUnique({ where: { id } });
  if (!existing) {
    return { success: false as const, errors: { general: "Deal not found" } };
  }

  await prisma.deal.delete({ where: { id } });
  return { success: true as const };
}

export async function bulkUpdateDeals(input: BulkUpdateDealsInput) {
  const validation = validateBulkUpdateInput(input);
  if (!validation.success) {
    return { success: false as const, errors: validation.errors };
  }

  const { ids, progress, status } = validation.data;
  const deals = await prisma.deal.findMany({
    where: { id: { in: ids } },
  });

  if (deals.length !== ids.length) {
    return {
      success: false as const,
      errors: { general: "One or more deals were not found" },
    };
  }

  await prisma.$transaction(async (tx) => {
    for (const deal of deals) {
      const updateData: Prisma.DealUpdateInput = {};
      if (progress) updateData.progress = progress;
      if (status) {
        updateData.status = status;
        if (status === "won" && !deal.wonDate) {
          updateData.wonDate = new Date();
        }
      }

      const updated = await tx.deal.update({
        where: { id: deal.id },
        data: updateData,
      });

      if (progress && deal.progress !== progress) {
        await handleProgressChange(tx, deal.id, deal.progress, progress);
      } else {
        await tx.dealActivity.create({
          data: {
            dealId: deal.id,
            actionType: "updated",
            fieldName: progress ? "progress" : "status",
            oldValue: progress ? deal.progress : deal.status,
            newValue: progress ? progress : status ?? deal.status,
            actor: "system",
          },
        });
      }

      if (status && deal.status !== updated.status) {
        await logActivity(
          deal.id,
          "status_change",
          "status",
          deal.status,
          updated.status,
        );
      }
    }
  });

  const updatedDeals = await prisma.deal.findMany({
    where: { id: { in: ids } },
  });

  return {
    success: true as const,
    data: updatedDeals.map((deal) => serializeDeal(deal)),
  };
}

export type DealService = {
  listDeals: typeof listDeals;
  getDealById: typeof getDealById;
  createDeal: typeof createDeal;
  updateDeal: typeof updateDeal;
  deleteDeal: typeof deleteDeal;
  bulkUpdateDeals: typeof bulkUpdateDeals;
};
