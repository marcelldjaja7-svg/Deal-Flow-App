import type { Deal } from "@prisma/client";

import type { DealListItem } from "./types";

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

export function serializeDeal(deal: Deal): DealListItem {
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
    status: deal.status,
    wonDate: toIsoDate(deal.wonDate),
    lostReason: deal.lostReason,
    deliveryStart: toIsoDate(deal.deliveryStart),
    deliveryEnd: toIsoDate(deal.deliveryEnd),
    deliveryNotes: deal.deliveryNotes,
    dealTotal: Number(deal.dealTotal),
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
