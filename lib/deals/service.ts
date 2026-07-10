import type { Deal, DealProgress, Prisma } from "@prisma/client";

import prisma from "@/lib/prisma";

import {
  CLOSED_DEAL_PROGRESS,
  DEFAULT_DEAL_SORT,
  SORTABLE_DEAL_FIELDS,
  WON_DEAL_PROGRESS,
} from "./constants";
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
  const progress = input.progress ?? "inquiry";

  return {
    companyName: input.companyName,
    pic: input.pic,
    contactTel: input.contactTel,
    contactEmail: input.contactEmail,
    location: input.location,
    inquiry: input.inquiry,
    brand: input.brand,
    progress,
    wonDate:
      WON_DEAL_PROGRESS.includes(progress)
        ? toDate(input.wonDate) ?? new Date()
        : toDate(input.wonDate),
    lostReason: progress === "no_response" ? input.lostReason ?? null : input.lostReason ?? null,
    customerDeliveryStatus: input.customerDeliveryStatus ?? null,
    expectedDeliveryDate: toDate(input.expectedDeliveryDate),
    deliveryStart: toDate(input.deliveryStart),
    deliveryEnd: toDate(input.deliveryEnd),
    deliveryNotes: input.deliveryNotes,
    poNumber: input.poNumber?.trim() || null,
    currency: input.currency ?? "USD",
    inquiryDate: toDate(input.inquiryDate),
    poDate: toDate(input.poDate),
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

  if (query.progress) {
    where.progress = query.progress;
  }
  if (query.customerDeliveryStatus) {
    where.customerDeliveryStatus = query.customerDeliveryStatus;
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
    wonDate:
      input.wonDate !== undefined
        ? input.wonDate
        : existing.wonDate?.toISOString() ?? null,
    lostReason:
      input.lostReason !== undefined ? input.lostReason : existing.lostReason,
    customerDeliveryStatus:
      input.customerDeliveryStatus !== undefined
        ? input.customerDeliveryStatus
        : existing.customerDeliveryStatus,
    expectedDeliveryDate:
      input.expectedDeliveryDate !== undefined
        ? input.expectedDeliveryDate
        : existing.expectedDeliveryDate?.toISOString() ?? null,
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
    inquiryDate:
      input.inquiryDate !== undefined
        ? input.inquiryDate
        : existing.inquiryDate?.toISOString() ?? null,
    poDate:
      input.poDate !== undefined
        ? input.poDate
        : existing.poDate?.toISOString() ?? null,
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

  const { ids, progress } = validation.data;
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
      if (!progress) continue;

      const updateData: Prisma.DealUpdateInput = { progress };
      if (WON_DEAL_PROGRESS.includes(progress) && !deal.wonDate) {
        updateData.wonDate = new Date();
      }

      const updated = await tx.deal.update({
        where: { id: deal.id },
        data: updateData,
      });

      if (deal.progress !== progress) {
        await handleProgressChange(tx, deal.id, deal.progress, progress);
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

export { CLOSED_DEAL_PROGRESS, WON_DEAL_PROGRESS };

export type DealService = {
  listDeals: typeof listDeals;
  getDealById: typeof getDealById;
  createDeal: typeof createDeal;
  updateDeal: typeof updateDeal;
  deleteDeal: typeof deleteDeal;
  bulkUpdateDeals: typeof bulkUpdateDeals;
};
