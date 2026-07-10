import type {
  Deal,
  DealActivity,
  DealLineItem,
  ProductMaster,
  SupplierPipelineItem,
} from "@prisma/client";

import { getDeliveryStatusLabel } from "./delivery-status";
import type {
  ActivityDto,
  DealListItem,
  LineItemDto,
  SupplierItemDto,
} from "./types";

function parseTags(tags: Deal["tags"]): string[] {
  if (!tags) return [];
  if (Array.isArray(tags)) {
    return tags.filter((tag): tag is string => typeof tag === "string");
  }
  return [];
}

function toIsoDate(value: Date | null | undefined): string | null {
  if (!value) return null;
  return value.toISOString();
}

function sumLineMetric(
  lineItems: Pick<DealLineItem, "qty" | "amount" | "totalAmount">[],
  field: "qty" | "amount" | "totalAmount",
) {
  return lineItems.reduce((sum, item) => sum + Number(item[field]), 0);
}

function resolvePoNumber(
  deal: Pick<Deal, "poNumber">,
  supplierItems: Pick<SupplierPipelineItem, "poNumber">[],
) {
  if (deal.poNumber?.trim()) return deal.poNumber.trim();
  const supplierPo = supplierItems.find((item) => item.poNumber?.trim());
  return supplierPo?.poNumber?.trim() ?? null;
}

export function serializeDeal(
  deal: Deal,
  extras?: {
    lineItems?: (Pick<DealLineItem, "qty" | "amount" | "totalAmount"> &
      Partial<Pick<DealLineItem, "id" | "unitPrice" | "brand" | "itemName">>)[];
    supplierItems?: Pick<SupplierPipelineItem, "poNumber">[];
  },
): DealListItem {
  const lineItems = extras?.lineItems ?? [];
  const supplierItems = extras?.supplierItems ?? [];
  const qty = sumLineMetric(lineItems, "qty");
  const amount = sumLineMetric(lineItems, "amount");
  const totalAmount =
    lineItems.length > 0 ? sumLineMetric(lineItems, "totalAmount") : Number(deal.dealTotal);

  const lineItemSummaries = lineItems.map((item) => ({
    id: item.id ?? null,
    brand: item.brand ?? deal.brand ?? "General",
    itemName: item.itemName ?? "Item",
    qty: Number(item.qty),
    amount: Number(item.amount),
    totalAmount: Number(item.totalAmount),
  }));

  return {
    id: deal.id,
    companyName: deal.companyName,
    pic: deal.pic,
    contactTel: deal.contactTel,
    contactEmail: deal.contactEmail,
    location: deal.location,
    inquiry: deal.inquiry,
    brand: deal.brand,
    progress: deal.progress,
    wonDate: toIsoDate(deal.wonDate),
    lostReason: deal.lostReason,
    deliveryStart: toIsoDate(deal.deliveryStart),
    deliveryEnd: toIsoDate(deal.deliveryEnd),
    deliveryNotes: deal.deliveryNotes,
    dealTotal: Number(deal.dealTotal),
    poNumber: resolvePoNumber(deal, supplierItems),
    qty,
    amount,
    totalAmount,
    lineItemCount: lineItems.length,
    primaryLineItemId: lineItems[0]?.id ?? null,
    lineItems: lineItemSummaries,
    deliveryStatus: getDeliveryStatusLabel({
      progress: deal.progress,
      deliveryEnd: deal.deliveryEnd,
    }),
    currency: deal.currency,
    nextActionDate: toIsoDate(deal.nextActionDate),
    nextActionNote: deal.nextActionNote,
    tags: parseTags(deal.tags),
    notes: deal.notes,
    isBacklogged: deal.isBacklogged,
    createdAt: deal.createdAt.toISOString(),
    updatedAt: deal.updatedAt.toISOString(),
  };
}

export function serializeLineItem(
  item: DealLineItem & { product?: ProductMaster | null },
): LineItemDto {
  return {
    id: item.id,
    dealId: item.dealId,
    productId: item.productId,
    sku: item.product?.sku ?? null,
    category: item.product?.category ?? null,
    brand: item.brand,
    itemName: item.itemName,
    qty: Number(item.qty),
    unitPrice: Number(item.unitPrice),
    amount: Number(item.amount),
    taxPercent: Number(item.taxPercent),
    totalAmount: Number(item.totalAmount),
    currency: item.currency,
    sortOrder: item.sortOrder,
    notes: item.notes,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  };
}

export function serializeSupplierItem(
  item: SupplierPipelineItem,
): SupplierItemDto {
  return {
    id: item.id,
    dealId: item.dealId,
    supplierMasterId: item.supplierMasterId,
    lineItemId: item.lineItemId,
    supplierName: item.supplierName,
    itemDescription: item.itemDescription,
    status: item.status,
    poNumber: item.poNumber,
    quoteReceivedDate: toIsoDate(item.quoteReceivedDate),
    poIssuedDate: toIsoDate(item.poIssuedDate),
    expectedDeliveryDate: toIsoDate(item.expectedDeliveryDate),
    actualDeliveryDate: toIsoDate(item.actualDeliveryDate),
    qty: item.qty !== null ? Number(item.qty) : null,
    amount: item.amount !== null ? Number(item.amount) : null,
    currency: item.currency,
    notes: item.notes,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  };
}

export function serializeActivity(activity: DealActivity): ActivityDto {
  return {
    id: activity.id,
    dealId: activity.dealId,
    actionType: activity.actionType,
    fieldName: activity.fieldName,
    oldValue: activity.oldValue,
    newValue: activity.newValue,
    actor: activity.actor,
    createdAt: activity.createdAt.toISOString(),
  };
}
