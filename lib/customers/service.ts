import prisma from "@/lib/prisma";
import { serializeDeal } from "@/lib/deals/serialize";
import type { DealProgress } from "@prisma/client";

export async function listCustomerRecords(filters?: {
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
  });

  return deals.map(serializeDeal);
}
