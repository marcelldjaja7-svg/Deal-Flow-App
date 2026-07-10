import prisma from "@/lib/prisma";
import { serializeDeal } from "@/lib/deals/serialize";
import {
  CLOSED_DEAL_PROGRESS,
  WON_DEAL_PROGRESS,
} from "@/lib/deals/constants";
import type { DealProgress } from "@prisma/client";

export type CustomerMasterRecord = {
  companyName: string;
  pic: string;
  contactTel: string | null;
  contactEmail: string | null;
  location: string | null;
  inquiry: string | null;
  brand: string | null;
  qty: number;
  amount: number;
  totalAmount: number;
  dealCount: number;
  ordersReceived: number;
  ordersReceivedValue: number;
  openPipelineValue: number;
  latestDealId: string | null;
  deals: ReturnType<typeof serializeDeal>[];
};

export async function listCustomerMasterData(filters?: {
  search?: string;
  progress?: DealProgress;
}) {
  const where: Record<string, unknown> = {};

  if (filters?.progress) {
    where.progress = filters.progress;
  }

  if (filters?.search?.trim()) {
    const search = filters.search.trim();
    where.OR = [
      { companyName: { contains: search } },
      { pic: { contains: search } },
      { contactEmail: { contains: search } },
      { contactTel: { contains: search } },
      { location: { contains: search } },
      { brand: { contains: search } },
      { inquiry: { contains: search } },
    ];
  }

  const deals = await prisma.deal.findMany({
    where,
    orderBy: [{ companyName: "asc" }, { updatedAt: "desc" }],
    include: {
      lineItems: { select: { qty: true, amount: true, totalAmount: true } },
      supplierItems: { select: { poNumber: true } },
    },
  });

  const grouped = new Map<string, CustomerMasterRecord>();

  for (const deal of deals) {
    const key = deal.companyName.trim().toLowerCase();
    const serialized = serializeDeal(deal, {
      lineItems: deal.lineItems,
      supplierItems: deal.supplierItems,
    });

    const isReceived = WON_DEAL_PROGRESS.includes(deal.progress);
    const isOpen =
      !CLOSED_DEAL_PROGRESS.includes(deal.progress) && !deal.isBacklogged;

    const existing = grouped.get(key);
    if (!existing) {
      grouped.set(key, {
        companyName: deal.companyName,
        pic: deal.pic,
        contactTel: deal.contactTel,
        contactEmail: deal.contactEmail,
        location: deal.location,
        inquiry: deal.inquiry,
        brand: deal.brand,
        qty: serialized.qty,
        amount: serialized.amount,
        totalAmount: serialized.totalAmount,
        dealCount: 1,
        ordersReceived: isReceived ? 1 : 0,
        ordersReceivedValue: isReceived ? serialized.totalAmount : 0,
        openPipelineValue: isOpen ? serialized.totalAmount : 0,
        latestDealId: deal.id,
        deals: [serialized],
      });
      continue;
    }

    existing.qty += serialized.qty;
    existing.amount += serialized.amount;
    existing.totalAmount += serialized.totalAmount;
    existing.dealCount += 1;
    existing.ordersReceived += isReceived ? 1 : 0;
    existing.ordersReceivedValue += isReceived ? serialized.totalAmount : 0;
    existing.openPipelineValue += isOpen ? serialized.totalAmount : 0;
    existing.deals.push(serialized);
  }

  const data = Array.from(grouped.values()).sort((a, b) =>
    a.companyName.localeCompare(b.companyName),
  );

  const summary = {
    customerCount: data.length,
    totalOrdersReceived: data.reduce((sum, row) => sum + row.ordersReceived, 0),
    totalOrdersReceivedValue: data.reduce(
      (sum, row) => sum + row.ordersReceivedValue,
      0,
    ),
    totalOpenPipelineValue: data.reduce(
      (sum, row) => sum + row.openPipelineValue,
      0,
    ),
  };

  return { data, summary };
}

/** @deprecated Use listCustomerMasterData */
export async function listCustomerRecords(filters?: {
  search?: string;
  progress?: DealProgress;
}) {
  const result = await listCustomerMasterData(filters);
  return result.data.flatMap((customer) => customer.deals);
}
