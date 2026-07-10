import type { SupplierStatus } from "@prisma/client";
import type { Prisma } from "@prisma/client";

import { calculateDealTotal, calculateLineItemTotals } from "@/lib/deal-calculations";
import { getActiveBacklogForDeal } from "@/lib/backlog/service";
import { linkLineItemToProduct, syncLineItemToProduct } from "@/lib/products/sync";
import prisma from "@/lib/prisma";
import { findOrCreateSupplier } from "@/lib/supplier-masters/service";

import {
  ISSUED_SUPPLIER_STATUSES,
  SUPPLIER_POST_QUOTE_STATUSES,
} from "./constants";
import {
  deriveProcurementLabel,
  deriveProcurementState,
} from "./procurement";
import {
  serializeActivity,
  serializeDeal,
  serializeLineItem,
  serializeSupplierItem,
} from "./serialize";
import type {
  DealDetail,
  LineItemInput,
  SupplierItemInput,
} from "./types";

async function applyDealTotalInTransaction(
  tx: Prisma.TransactionClient,
  dealId: string,
) {
  const lineItems = await tx.dealLineItem.findMany({ where: { dealId } });
  const dealTotal = calculateDealTotal(lineItems);
  await tx.deal.update({
    where: { id: dealId },
    data: { dealTotal },
  });
}

async function countIssuedSuppliers(dealId: string, lineItemId?: string) {
  return prisma.supplierPipelineItem.count({
    where: {
      dealId,
      status: { in: ISSUED_SUPPLIER_STATUSES },
      ...(lineItemId ? { lineItemId } : {}),
    },
  });
}

function issuedSupplierWarning(count: number, context?: string) {
  if (count === 0) return [];
  const suffix = context ? ` (${context})` : "";
  return [
    `Deal has ${count} supplier item(s) with issued POs${suffix}. Review supplier pipeline before saving.`,
  ];
}

async function validateLineItemBelongsToDeal(
  dealId: string,
  lineItemId: string | null | undefined,
) {
  if (!lineItemId) return null;
  const item = await prisma.dealLineItem.findFirst({
    where: { id: lineItemId, dealId },
  });
  if (!item) {
    return { general: "Line item does not belong to this deal" };
  }
  return null;
}

const POST_WAITING_QUOTE: SupplierStatus[] = [
  "po_issued",
  "on_delivery",
  "delivered",
];

export async function getDealDetail(id: string): Promise<DealDetail | null> {
  const deal = await prisma.deal.findUnique({
    where: { id },
    include: {
      lineItems: {
        orderBy: { sortOrder: "asc" },
        include: { product: true },
      },
      supplierItems: { orderBy: { createdAt: "asc" } },
      activities: { orderBy: { createdAt: "desc" }, take: 20 },
    },
  });

  if (!deal) return null;

  const activeBacklog = deal.isBacklogged
    ? await getActiveBacklogForDeal(id)
    : null;

  const serialized = serializeDeal(deal, {
    lineItems: deal.lineItems,
    supplierItems: deal.supplierItems,
  });

  return {
    ...serialized,
    lineItems: deal.lineItems.map(serializeLineItem),
    supplierItems: deal.supplierItems.map(serializeSupplierItem),
    activities: deal.activities.map(serializeActivity),
    backlog: activeBacklog
      ? {
          id: activeBacklog.id,
          reason: activeBacklog.reason,
          priority: activeBacklog.priority,
          followUpDate: activeBacklog.followUpDate?.toISOString() ?? null,
          notes: activeBacklog.notes,
        }
      : null,
    procurementState: deriveProcurementState(deal.supplierItems),
    procurementLabel: deriveProcurementLabel(deal.supplierItems),
  };
}

function validateLineItemInput(input: Partial<LineItemInput>) {
  const errors: Record<string, string> = {};

  if (!input.brand?.trim()) errors.brand = "Brand is required";
  if (!input.itemName?.trim()) errors.itemName = "Item name is required";
  if (input.qty === undefined || input.qty < 0) errors.qty = "Quantity must be zero or positive";
  if (input.unitPrice === undefined || input.unitPrice < 0) {
    errors.unitPrice = "Unit price must be zero or positive";
  }

  return errors;
}

export async function createLineItem(dealId: string, input: LineItemInput) {
  const deal = await prisma.deal.findUnique({ where: { id: dealId } });
  if (!deal) {
    return { success: false as const, errors: { general: "Deal not found" } };
  }

  const errors = validateLineItemInput(input);
  if (Object.keys(errors).length > 0) {
    return { success: false as const, errors };
  }

  const { amount, totalAmount } = calculateLineItemTotals(
    input.qty,
    input.unitPrice,
    input.taxPercent ?? 0,
  );

  let productId = input.productId ?? null;
  if (!productId) {
    productId = await linkLineItemToProduct({
      name: input.itemName,
      brand: input.brand,
      sku: input.sku,
      category: input.category,
      unitPrice: input.unitPrice,
      currency: input.currency ?? deal.currency,
    });
  }

  const count = await prisma.dealLineItem.count({ where: { dealId } });
  const issuedCount = await countIssuedSuppliers(dealId);

  const item = await prisma.$transaction(async (tx) => {
    const created = await tx.dealLineItem.create({
      data: {
        dealId,
        productId,
        brand: input.brand.trim(),
        itemName: input.itemName.trim(),
        qty: input.qty,
        unitPrice: input.unitPrice,
        amount,
        taxPercent: input.taxPercent ?? 0,
        totalAmount,
        currency: input.currency ?? deal.currency,
        sortOrder: count,
        notes: input.notes?.trim() || null,
      },
      include: { product: true },
    });

    await applyDealTotalInTransaction(tx, dealId);

    await tx.dealActivity.create({
      data: {
        dealId,
        actionType: "updated",
        fieldName: "line_item",
        newValue: `Added ${created.itemName}`,
        actor: "system",
      },
    });

    return created;
  });

  await syncLineItemToProduct(item.id);
  const detail = await getDealDetail(dealId);

  return {
    success: true as const,
    data: serializeLineItem(item),
    deal: detail,
    warnings: issuedSupplierWarning(issuedCount),
  };
}

export async function updateLineItem(
  dealId: string,
  lineItemId: string,
  input: Partial<LineItemInput>,
) {
  const existing = await prisma.dealLineItem.findFirst({
    where: { id: lineItemId, dealId },
    include: { product: true },
  });

  if (!existing) {
    return { success: false as const, errors: { general: "Line item not found" } };
  }

  const merged: LineItemInput = {
    productId: input.productId !== undefined ? input.productId : existing.productId,
    sku: input.sku !== undefined ? input.sku : existing.product?.sku ?? null,
    category:
      input.category !== undefined ? input.category : existing.product?.category ?? null,
    brand: input.brand ?? existing.brand,
    itemName: input.itemName ?? existing.itemName,
    qty: input.qty ?? Number(existing.qty),
    unitPrice: input.unitPrice ?? Number(existing.unitPrice),
    taxPercent: input.taxPercent ?? Number(existing.taxPercent),
    currency: input.currency !== undefined ? input.currency : existing.currency,
    notes: input.notes !== undefined ? input.notes : existing.notes,
  };

  const errors = validateLineItemInput(merged);
  if (Object.keys(errors).length > 0) {
    return { success: false as const, errors };
  }

  const { amount, totalAmount } = calculateLineItemTotals(
    merged.qty,
    merged.unitPrice,
    merged.taxPercent ?? 0,
  );

  const catalogChanged =
    merged.brand.trim() !== existing.brand.trim() ||
    merged.itemName.trim() !== existing.itemName.trim() ||
    (merged.sku ?? "") !== (existing.product?.sku ?? "") ||
    (merged.category ?? "") !== (existing.product?.category ?? "");

  let productId = merged.productId ?? existing.productId;
  if (!productId || catalogChanged) {
    productId = await linkLineItemToProduct({
      name: merged.itemName,
      brand: merged.brand,
      sku: merged.sku,
      category: merged.category,
      unitPrice: merged.unitPrice,
      currency: merged.currency ?? undefined,
    });
  }

  const issuedCount = await countIssuedSuppliers(dealId, lineItemId);

  const item = await prisma.$transaction(async (tx) => {
    const updated = await tx.dealLineItem.update({
      where: { id: lineItemId },
      data: {
        productId,
        brand: merged.brand.trim(),
        itemName: merged.itemName.trim(),
        qty: merged.qty,
        unitPrice: merged.unitPrice,
        amount,
        taxPercent: merged.taxPercent ?? 0,
        totalAmount,
        currency: merged.currency,
        notes: merged.notes?.trim() || null,
      },
      include: { product: true },
    });

    await applyDealTotalInTransaction(tx, dealId);

    await tx.dealActivity.create({
      data: {
        dealId,
        actionType: "updated",
        fieldName: "line_item",
        newValue: `Updated ${updated.itemName}`,
        actor: "system",
      },
    });

    return updated;
  });

  await syncLineItemToProduct(item.id);
  const detail = await getDealDetail(dealId);

  return {
    success: true as const,
    data: serializeLineItem(item),
    deal: detail,
    warnings: issuedSupplierWarning(issuedCount, "linked to this line item"),
  };
}

export async function deleteLineItem(dealId: string, lineItemId: string) {
  const existing = await prisma.dealLineItem.findFirst({
    where: { id: lineItemId, dealId },
  });

  if (!existing) {
    return { success: false as const, errors: { general: "Line item not found" } };
  }

  const issuedCount = await countIssuedSuppliers(dealId, lineItemId);

  await prisma.$transaction(async (tx) => {
    await tx.dealLineItem.delete({ where: { id: lineItemId } });
    await applyDealTotalInTransaction(tx, dealId);
    await tx.dealActivity.create({
      data: {
        dealId,
        actionType: "updated",
        fieldName: "line_item",
        oldValue: existing.itemName,
        newValue: "Deleted",
        actor: "system",
      },
    });
  });

  const detail = await getDealDetail(dealId);

  return {
    success: true as const,
    deal: detail,
    warnings: issuedSupplierWarning(issuedCount, "linked to this line item"),
  };
}

function toDate(value: string | null | undefined) {
  if (!value) return null;
  return new Date(value);
}

function validateSupplierInput(input: Partial<SupplierItemInput>) {
  const errors: Record<string, string> = {};

  if (!input.supplierName?.trim()) errors.supplierName = "Supplier name is required";
  if (!input.itemDescription?.trim()) {
    errors.itemDescription = "Item description is required";
  }

  return errors;
}

export async function createSupplierItem(dealId: string, input: SupplierItemInput) {
  const deal = await prisma.deal.findUnique({ where: { id: dealId } });
  if (!deal) {
    return { success: false as const, errors: { general: "Deal not found" } };
  }

  const errors = validateSupplierInput(input);
  if (Object.keys(errors).length > 0) {
    return { success: false as const, errors };
  }

  const lineItemError = await validateLineItemBelongsToDeal(dealId, input.lineItemId);
  if (lineItemError) {
    return { success: false as const, errors: lineItemError };
  }

  const supplierMasterId =
    input.supplierMasterId ??
    (await findOrCreateSupplier({ companyName: input.supplierName }));

  const item = await prisma.$transaction(async (tx) => {
    const created = await tx.supplierPipelineItem.create({
      data: {
        dealId,
        supplierMasterId,
        lineItemId: input.lineItemId ?? null,
        supplierName: input.supplierName.trim(),
        itemDescription: input.itemDescription.trim(),
        status: input.status ?? "waiting_quote",
        poNumber: input.poNumber?.trim() || null,
        quoteReceivedDate: toDate(input.quoteReceivedDate),
        poIssuedDate: toDate(input.poIssuedDate),
        expectedDeliveryDate: toDate(input.expectedDeliveryDate),
        actualDeliveryDate: toDate(input.actualDeliveryDate),
        qty: input.qty ?? null,
        amount: input.amount ?? null,
        currency: input.currency ?? deal.currency,
        notes: input.notes?.trim() || null,
      },
    });

    await tx.dealActivity.create({
      data: {
        dealId,
        actionType: "updated",
        fieldName: "supplier_pipeline",
        newValue: `Added ${created.supplierName}`,
        actor: "system",
      },
    });

    return created;
  });

  const detail = await getDealDetail(dealId);

  return {
    success: true as const,
    data: serializeSupplierItem(item),
    deal: detail,
  };
}

export async function updateSupplierItem(
  dealId: string,
  supplierId: string,
  input: Partial<SupplierItemInput>,
) {
  const existing = await prisma.supplierPipelineItem.findFirst({
    where: { id: supplierId, dealId },
  });

  if (!existing) {
    return { success: false as const, errors: { general: "Supplier item not found" } };
  }

  if (
    SUPPLIER_POST_QUOTE_STATUSES.includes(existing.status) &&
    (input.supplierName !== undefined ||
      input.itemDescription !== undefined ||
      input.lineItemId !== undefined ||
      input.qty !== undefined ||
      input.amount !== undefined)
  ) {
    return {
      success: false as const,
      errors: {
        general:
          "Cannot change supplier allocation fields after PO is issued. Update status or dates only.",
      },
    };
  }

  const merged: SupplierItemInput = {
    supplierMasterId:
      input.supplierMasterId !== undefined
        ? input.supplierMasterId
        : existing.supplierMasterId,
    supplierName: input.supplierName ?? existing.supplierName,
    itemDescription: input.itemDescription ?? existing.itemDescription,
    lineItemId: input.lineItemId !== undefined ? input.lineItemId : existing.lineItemId,
    status: input.status ?? existing.status,
    poNumber: input.poNumber !== undefined ? input.poNumber : existing.poNumber,
    quoteReceivedDate:
      input.quoteReceivedDate !== undefined
        ? input.quoteReceivedDate
        : existing.quoteReceivedDate?.toISOString() ?? null,
    poIssuedDate:
      input.poIssuedDate !== undefined
        ? input.poIssuedDate
        : existing.poIssuedDate?.toISOString() ?? null,
    expectedDeliveryDate:
      input.expectedDeliveryDate !== undefined
        ? input.expectedDeliveryDate
        : existing.expectedDeliveryDate?.toISOString() ?? null,
    actualDeliveryDate:
      input.actualDeliveryDate !== undefined
        ? input.actualDeliveryDate
        : existing.actualDeliveryDate?.toISOString() ?? null,
    qty: input.qty !== undefined ? input.qty : existing.qty !== null ? Number(existing.qty) : null,
    amount:
      input.amount !== undefined
        ? input.amount
        : existing.amount !== null
          ? Number(existing.amount)
          : null,
    currency: input.currency !== undefined ? input.currency : existing.currency,
    notes: input.notes !== undefined ? input.notes : existing.notes,
  };

  const errors = validateSupplierInput(merged);
  if (Object.keys(errors).length > 0) {
    return { success: false as const, errors };
  }

  const lineItemError = await validateLineItemBelongsToDeal(dealId, merged.lineItemId);
  if (lineItemError) {
    return { success: false as const, errors: lineItemError };
  }

  const supplierMasterId =
    merged.supplierMasterId ??
    (await findOrCreateSupplier({ companyName: merged.supplierName }));

  const deal = await prisma.deal.findUnique({ where: { id: dealId } });

  const item = await prisma.$transaction(async (tx) => {
    const updated = await tx.supplierPipelineItem.update({
      where: { id: supplierId },
      data: {
        supplierMasterId,
        lineItemId: merged.lineItemId ?? null,
        supplierName: merged.supplierName.trim(),
        itemDescription: merged.itemDescription.trim(),
        status: merged.status ?? "waiting_quote",
        poNumber: merged.poNumber?.trim() || null,
        quoteReceivedDate: toDate(merged.quoteReceivedDate),
        poIssuedDate: toDate(merged.poIssuedDate),
        expectedDeliveryDate: toDate(merged.expectedDeliveryDate),
        actualDeliveryDate: toDate(merged.actualDeliveryDate),
        qty: merged.qty ?? null,
        amount: merged.amount ?? null,
        currency: merged.currency,
        notes: merged.notes?.trim() || null,
      },
    });

    if (existing.status !== updated.status) {
      await tx.dealActivity.create({
        data: {
          dealId,
          actionType: "status_change",
          fieldName: "supplier_status",
          oldValue: existing.status,
          newValue: updated.status,
          actor: "system",
        },
      });
    }

    return updated;
  });

  const detail = await getDealDetail(dealId);

  const statusAdvancedPastQuote =
    existing.status === "waiting_quote" &&
    POST_WAITING_QUOTE.includes(item.status) &&
    existing.status !== item.status;

  let suggestPromoteBacklog = false;
  if (statusAdvancedPastQuote) {
    const backlog = await getActiveBacklogForDeal(dealId);
    if (backlog?.reason === "waiting_quote") {
      suggestPromoteBacklog = true;
    }
  }

  const suggestProgressOnDelivery =
    item.status === "on_delivery" &&
    deal !== null &&
    !["on_delivery", "delivered", "lost"].includes(deal.progress);

  return {
    success: true as const,
    data: serializeSupplierItem(item),
    deal: detail,
    suggestPromoteBacklog,
    suggestProgressOnDelivery,
  };
}

export async function deleteSupplierItem(dealId: string, supplierId: string) {
  const existing = await prisma.supplierPipelineItem.findFirst({
    where: { id: supplierId, dealId },
  });

  if (!existing) {
    return { success: false as const, errors: { general: "Supplier item not found" } };
  }

  if (ISSUED_SUPPLIER_STATUSES.includes(existing.status)) {
    return {
      success: false as const,
      errors: {
        general: "Cannot delete supplier item after PO is issued.",
      },
    };
  }

  await prisma.$transaction(async (tx) => {
    await tx.supplierPipelineItem.delete({ where: { id: supplierId } });
    await tx.dealActivity.create({
      data: {
        dealId,
        actionType: "updated",
        fieldName: "supplier_pipeline",
        oldValue: existing.supplierName,
        newValue: "Deleted",
        actor: "system",
      },
    });
  });

  const detail = await getDealDetail(dealId);

  return { success: true as const, deal: detail };
}
