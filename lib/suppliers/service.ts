import prisma from "@/lib/prisma";
import type { SupplierPipelineRow } from "@/lib/deals/types";

function normalizeCategory(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase();
}

function categoriesMatch(
  supplierCategory: string,
  lineItemCategory: string | null | undefined,
): boolean {
  const supplier = normalizeCategory(supplierCategory);
  const item = normalizeCategory(lineItemCategory);

  if (!supplier) return false;
  if (!item) return false;
  return supplier === item;
}

export async function listSupplierPipeline(filters?: {
  supplier?: string;
  search?: string;
  dealProgress?: string;
}) {
  const where: Record<string, unknown> = {
    dealId: { not: null },
  };

  if (filters?.supplier) {
    where.supplierName = { contains: filters.supplier };
  }
  if (filters?.search) {
    where.OR = [
      { supplierName: { contains: filters.search } },
      { category: { contains: filters.search } },
    ];
  }

  const supplierItems = await prisma.supplierPipelineItem.findMany({
    where,
    orderBy: [{ supplierName: "asc" }, { category: "asc" }],
    include: {
      deal: {
        select: {
          id: true,
          companyName: true,
          progress: true,
          currency: true,
          lineItems: {
            orderBy: { sortOrder: "asc" },
            include: { product: true },
          },
        },
      },
      supplierMaster: { select: { id: true, companyName: true } },
    },
  });

  const rows: SupplierPipelineRow[] = [];
  const claimedLineItems = new Map<string, Set<string>>();

  for (const supplierItem of supplierItems) {
    const deal = supplierItem.deal;
    if (!deal) continue;

    if (filters?.dealProgress && deal.progress !== filters.dealProgress) {
      continue;
    }

    const claimed = claimedLineItems.get(deal.id) ?? new Set<string>();

    const matchedLineItems = deal.lineItems.filter((lineItem) => {
      if (claimed.has(lineItem.id)) return false;
      return categoriesMatch(supplierItem.category, lineItem.product?.category);
    });

    if (matchedLineItems.length === 0) {
      rows.push({
        id: `${supplierItem.id}-empty`,
        supplierName: supplierItem.supplierName,
        supplierMasterId: supplierItem.supplierMasterId,
        itemName: "—",
        category: supplierItem.category,
        dealId: deal.id,
        dealCompany: deal.companyName,
        dealProgress: deal.progress,
        unitCost: null,
        totalCost: null,
        qty: 0,
        amount: 0,
        totalAmount: 0,
        gpm: null,
        gpmPercent: null,
        currency: deal.currency,
        lineItemId: "",
      });
      continue;
    }

    for (const lineItem of matchedLineItems) {
      claimed.add(lineItem.id);
      claimedLineItems.set(deal.id, claimed);

      const qty = Number(lineItem.qty);
      const amount = Number(lineItem.amount);
      const totalAmount = Number(lineItem.totalAmount);
      const unitCost =
        lineItem.product?.costPrice !== null && lineItem.product?.costPrice !== undefined
          ? Number(lineItem.product.costPrice)
          : null;
      const totalCost = unitCost !== null ? unitCost * qty : null;
      const gpm = totalCost !== null ? amount - totalCost : null;
      const gpmPercent =
        gpm !== null && amount > 0 ? (gpm / amount) * 100 : null;

      rows.push({
        id: `${supplierItem.id}-${lineItem.id}`,
        supplierName: supplierItem.supplierName,
        supplierMasterId: supplierItem.supplierMasterId,
        itemName: lineItem.itemName,
        category: supplierItem.category,
        dealId: deal.id,
        dealCompany: deal.companyName,
        dealProgress: deal.progress,
        unitCost,
        totalCost,
        qty,
        amount,
        totalAmount,
        gpm,
        gpmPercent,
        currency: lineItem.currency ?? deal.currency,
        lineItemId: lineItem.id,
      });
    }
  }

  const supplierCount = new Set(rows.map((row) => row.supplierName)).size;
  const dealCount = new Set(rows.map((row) => row.dealId).filter(Boolean)).size;

  return {
    rows,
    summary: {
      rowCount: rows.length,
      supplierCount,
      dealCount,
    },
  };
}
