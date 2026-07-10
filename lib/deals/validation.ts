import {
  CustomerDeliveryStatus,
  DealProgress,
  LostReason,
} from "@prisma/client";

import { DELIVERY_TRACKED_PROGRESS } from "./constants";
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

function validateDeliveryFields(
  progress: DealProgress,
  customerDeliveryStatus: CustomerDeliveryStatus | null,
  expectedDeliveryDate: Date | null,
  errors: Record<string, string>,
) {
  if (!DELIVERY_TRACKED_PROGRESS.includes(progress)) return;

  if (!customerDeliveryStatus) {
    errors.customerDeliveryStatus =
      "Delivery status is required for PO Received and Done deals";
  }
  if (!expectedDeliveryDate) {
    errors.expectedDeliveryDate =
      "Expected delivery date is required for PO Received and Done deals";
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

  if (input.progress !== undefined && !isEnumValue(input.progress, DealProgress)) {
    errors.progress = "Invalid progress stage";
  }
  if (
    input.lostReason !== undefined &&
    input.lostReason !== null &&
    !isEnumValue(input.lostReason, LostReason)
  ) {
    errors.lostReason = "Invalid lost reason";
  }
  if (
    input.customerDeliveryStatus !== undefined &&
    input.customerDeliveryStatus !== null &&
    !isEnumValue(input.customerDeliveryStatus, CustomerDeliveryStatus)
  ) {
    errors.customerDeliveryStatus = "Invalid delivery status";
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

  if (progress === "no_response" && !input.lostReason) {
    errors.lostReason = "Reason is required when marking No Response";
  }

  const deliveryStart = parseOptionalDate(input.deliveryStart, "deliveryStart", errors);
  const deliveryEnd = parseOptionalDate(input.deliveryEnd, "deliveryEnd", errors);
  const wonDate = parseOptionalDate(input.wonDate, "wonDate", errors);
  const inquiryDate = parseOptionalDate(input.inquiryDate, "inquiryDate", errors);
  const poDate = parseOptionalDate(input.poDate, "poDate", errors);
  const expectedDeliveryDate = parseOptionalDate(
    input.expectedDeliveryDate,
    "expectedDeliveryDate",
    errors,
  );

  const customerDeliveryStatus =
    input.customerDeliveryStatus === undefined
      ? null
      : input.customerDeliveryStatus;

  validateDeliveryFields(progress, customerDeliveryStatus, expectedDeliveryDate, errors);

  if (deliveryStart && deliveryEnd && deliveryEnd < deliveryStart) {
    errors.deliveryEnd = "Delivery end must be after start";
  }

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
      wonDate: wonDate?.toISOString() ?? null,
      lostReason: input.lostReason ?? null,
      customerDeliveryStatus,
      expectedDeliveryDate: expectedDeliveryDate?.toISOString() ?? null,
      deliveryStart: deliveryStart?.toISOString() ?? null,
      deliveryEnd: deliveryEnd?.toISOString() ?? null,
      deliveryNotes: input.deliveryNotes?.trim() || null,
      poNumber: input.poNumber?.trim() || null,
      dealTotal: input.dealTotal,
      currency: input.currency?.trim() || "USD",
      inquiryDate: inquiryDate?.toISOString() ?? null,
      poDate: poDate?.toISOString() ?? null,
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

  if (!input.progress) {
    errors.general = "Provide progress to update";
  }

  if (input.progress && !isEnumValue(input.progress, DealProgress)) {
    errors.progress = "Invalid progress stage";
  }

  if (Object.keys(errors).length > 0) {
    return { success: false, errors };
  }

  return {
    success: true,
    data: {
      ids: input.ids ?? [],
      progress: input.progress,
    },
  };
}
