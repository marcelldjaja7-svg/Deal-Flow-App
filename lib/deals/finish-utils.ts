function startOfDay(value: Date) {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate());
}

/** Delivery date must be after PO date to mark a deal finished. */
export function canMarkDealFinished(
  poDate: Date | string | null | undefined,
  expectedDeliveryDate: Date | string | null | undefined,
): boolean {
  if (!poDate || !expectedDeliveryDate) return false;
  const po = startOfDay(new Date(poDate));
  const delivery = startOfDay(new Date(expectedDeliveryDate));
  return delivery > po;
}

export function isDealFinished(progress: string): boolean {
  return progress === "done";
}

export function dealListItemCanFinish(deal: {
  progress: string;
  poDate: string | null;
  expectedDeliveryDate: string | null;
}): boolean {
  return (
    isDealFinished(deal.progress) ||
    canMarkDealFinished(deal.poDate, deal.expectedDeliveryDate)
  );
}
