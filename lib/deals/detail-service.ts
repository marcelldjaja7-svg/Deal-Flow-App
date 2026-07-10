import { calculateDealTotal, calculateLineItemTotals } from "@/lib/deal-calculations";
import { findOrCreateProduct } from "@/lib/products/service";
import prisma from "@/lib/prisma";
import { findOrCreateSupplier } from "@/lib/supplier-masters/service";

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

async function recalculateDealTotal(dealId: string) {
  const lineItems = await prisma.dealLineItem.findMany({ where: { dealId } });
  const dealTotal = calculateDealTotal(lineItems);
  await prisma.deal.update({
    where: { id: dealId },
    data: { dealTotal },
  });
}

export async function getDealDetail(id: string): Promise<DealDetail | null> {
  const deal = await prisma.deal.findUnique({
    where: { id },
    include: {
      lineItems: { orderBy: { sortOrder: "asc" } },
      supplierItems: { orderBy: { createdAt: "asc" } },
      activities: { orderBy: { createdAt: "desc" }, take: 20 },
    },
  });

  if (!deal) return null;

  return {
    ...serializeDeal(deal, {
      lineItems: deal.lineItems,
      supplierItems: deal.supplierItems,
    }),
    lineItems: deal.lineItems.map(serializeLineItem),
    supplierItems: deal.supplierItems.map(serializeSupplierItem),
    activities: deal.activities.map(serializeActivity),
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

  const productId = await findOrCreateProduct({
    name: input.itemName,
    brand: input.brand,
    unitPrice: input.unitPrice,
    currency: input.currency ?? deal.currency,
  });

  const count = await prisma.dealLineItem.count({ where: { dealId } });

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
    });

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

  await recalculateDealTotal(dealId);
  const detail = await getDealDetail(dealId);

  return {
    success: true as const,
    data: serializeLineItem(item),
    deal: detail,
  };
}

export async function updateLineItem(
  dealId: string,
  lineItemId: string,
  input: Partial<LineItemInput>,
) {
  const existing = await prisma.dealLineItem.findFirst({
    where: { id: lineItemId, dealId },
  });

  if (!existing) {
    return { success: false as const, errors: { general: "Line item not found" } };
  }

  const merged: LineItemInput = {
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

  const brandChanged = merged.brand.trim() !== existing.brand.trim();
  const itemNameChanged = merged.itemName.trim() !== existing.itemName.trim();
  let productId = existing.productId;

  if (!productId || brandChanged || itemNameChanged) {
    productId = await findOrCreateProduct({
      name: merged.itemName,
      brand: merged.brand,
      unitPrice: merged.unitPrice,
      currency: merged.currency ?? undefined,
    });
  }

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
    });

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

  await recalculateDealTotal(dealId);
  const detail = await getDealDetail(dealId);

  return {
    success: true as const,
    data: serializeLineItem(item),
    deal: detail,
  };
}

export async function deleteLineItem(dealId: string, lineItemId: string) {
  const existing = await prisma.dealLineItem.findFirst({
    where: { id: lineItemId, dealId },
  });

  if (!existing) {
    return { success: false as const, errors: { general: "Line item not found" } };
  }

  await prisma.$transaction(async (tx) => {
    await tx.dealLineItem.delete({ where: { id: lineItemId } });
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

  await recalculateDealTotal(dealId);
  const detail = await getDealDetail(dealId);

  return { success: true as const, deal: detail };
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

  await findOrCreateSupplier({ companyName: input.supplierName });

  const item = await prisma.$transaction(async (tx) => {
    const created = await tx.supplierPipelineItem.create({
      data: {
        dealId,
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

  const merged: SupplierItemInput = {
    supplierName: input.supplierName ?? existing.supplierName,
    itemDescription: input.itemDescription ?? existing.itemDescription,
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

  const item = await prisma.$transaction(async (tx) => {
    const updated = await tx.supplierPipelineItem.update({
      where: { id: supplierId },
      data: {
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

  return {
    success: true as const,
    data: serializeSupplierItem(item),
    deal: detail,
  };
}

export async function deleteSupplierItem(dealId: string, supplierId: string) {
  const existing = await prisma.supplierPipelineItem.findFirst({
    where: { id: supplierId, dealId },
  });

  if (!existing) {
    return { success: false as const, errors: { general: "Supplier item not found" } };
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
