import {
  DealProgress,
  DealStatus,
  LostReason,
} from "@prisma/client";

import { DELIVERY_REQUIRED_PROGRESS } from "./constants";
import type { BulkUpdateDealsInput, DealInput, ValidationResult } from "./types";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isEnumValue<T extends string>(
  value: unknown,
  enumObject: Record<string, T>,
): value is T {
  return typeof value === "string" && Object.values(enumObject).includes(value as T);
}

function parseOptionalDate(value: unknown, field: string, errors: Record<string, string>) {
  if (value === undefined || value === null || value === "") return null;
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) {
    errors[field] = "Invalid date";
    return null;
  }
  return date;
}

function validateDeliveryDates(
  progress: DealProgress,
  deliveryStart: Date | null,
  deliveryEnd: Date | null,
  errors: Record<string, string>,
) {
  if (!DELIVERY_REQUIRED_PROGRESS.includes(progress)) return;

  if (!deliveryStart) {
    errors.deliveryStart = "Delivery start date is required";
  }
  if (!deliveryEnd) {
    errors.deliveryEnd = "Delivery end date is required";
  }
  if (deliveryStart && deliveryEnd && deliveryEnd < deliveryStart) {
    errors.deliveryEnd = "Delivery end must be after start";
  }
}

export function validateDealInput(
  input: Partial<DealInput>,
  options: { isUpdate?: boolean } = {},
): ValidationResult<DealInput> {
  const errors: Record<string, string> = {};
  const isUpdate = options.isUpdate ?? false;

  const companyName = input.companyName?.trim();
  const pic = input.pic?.trim();

  if (!isUpdate || input.companyName !== undefined) {
    if (!companyName) errors.companyName = "Company name is required";
  }
  if (!isUpdate || input.pic !== undefined) {
    if (!pic) errors.pic = "PIC is required";
  }

  const progress = input.progress ?? "inquiry";
  const status = input.status ?? "open";

  if (input.progress !== undefined && !isEnumValue(input.progress, DealProgress)) {
    errors.progress = "Invalid progress stage";
  }
  if (input.status !== undefined && !isEnumValue(input.status, DealStatus)) {
    errors.status = "Invalid status";
  }
  if (
    input.lostReason !== undefined &&
    input.lostReason !== null &&
    !isEnumValue(input.lostReason, LostReason)
  ) {
    errors.lostReason = "Invalid lost reason";
  }

  if (input.contactEmail && !EMAIL_REGEX.test(input.contactEmail)) {
    errors.contactEmail = "Invalid email format";
  }

  if (
    input.dealTotal !== undefined &&
    (Number.isNaN(Number(input.dealTotal)) || Number(input.dealTotal) < 0)
  ) {
    errors.dealTotal = "Deal total must be zero or positive";
  }

  if (status === "lost" && !input.lostReason) {
    errors.lostReason = "Lost reason is required";
  }
  if (status === "won" && !input.wonDate) {
    // wonDate defaults to today on create when status is won
  }

  const deliveryStart = parseOptionalDate(input.deliveryStart, "deliveryStart", errors);
  const deliveryEnd = parseOptionalDate(input.deliveryEnd, "deliveryEnd", errors);
  const wonDate = parseOptionalDate(input.wonDate, "wonDate", errors);
  const nextActionDate = parseOptionalDate(
    input.nextActionDate,
    "nextActionDate",
    errors,
  );

  validateDeliveryDates(progress, deliveryStart, deliveryEnd, errors);

  if (Object.keys(errors).length > 0) {
    return { success: false, errors };
  }

  return {
    success: true,
    data: {
      companyName: companyName ?? "",
      pic: pic ?? "",
      contactTel: input.contactTel ?? null,
      contactEmail: input.contactEmail?.trim() || null,
      location: input.location?.trim() || null,
      inquiry: input.inquiry?.trim() || null,
      brand: input.brand?.trim() || null,
      progress,
      status,
      wonDate: wonDate?.toISOString() ?? null,
      lostReason: input.lostReason ?? null,
      deliveryStart: deliveryStart?.toISOString() ?? null,
      deliveryEnd: deliveryEnd?.toISOString() ?? null,
      deliveryNotes: input.deliveryNotes?.trim() || null,
      poNumber: input.poNumber?.trim() || null,
      dealTotal: input.dealTotal,
      currency: input.currency?.trim() || "USD",
      nextActionDate: nextActionDate?.toISOString() ?? null,
      nextActionNote: input.nextActionNote?.trim() || null,
      tags: input.tags ?? [],
      notes: input.notes?.trim() || null,
    },
  };
}

export function validateBulkUpdateInput(
  input: Partial<BulkUpdateDealsInput>,
): ValidationResult<BulkUpdateDealsInput> {
  const errors: Record<string, string> = {};

  if (!Array.isArray(input.ids) || input.ids.length === 0) {
    errors.ids = "At least one deal must be selected";
  }

  if (!input.progress && !input.status) {
    errors.general = "Provide progress or status to update";
  }

  if (input.progress && !isEnumValue(input.progress, DealProgress)) {
    errors.progress = "Invalid progress stage";
  }
  if (input.status && !isEnumValue(input.status, DealStatus)) {
    errors.status = "Invalid status";
  }

  if (Object.keys(errors).length > 0) {
    return { success: false, errors };
  }

  return {
    success: true,
    data: {
      ids: input.ids ?? [],
      progress: input.progress,
      status: input.status,
    },
  };
}
