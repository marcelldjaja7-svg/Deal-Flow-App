import { Decimal } from "@prisma/client/runtime/client";

/**
 * Compute line item amount and total (with tax).
 * See docs/DATA_MODEL.md §4.1
 */
export function calculateLineItemTotals(
  qty: Decimal | number,
  unitPrice: Decimal | number,
  taxPercent: Decimal | number = 0,
): { amount: Decimal; totalAmount: Decimal } {
  const qtyNum = Number(qty);
  const priceNum = Number(unitPrice);
  const taxNum = Number(taxPercent);

  const amount = new Decimal(qtyNum * priceNum);
  const totalAmount = new Decimal(amount.toNumber() * (1 + taxNum / 100));

  return { amount, totalAmount };
}

/**
 * Sum line item totals for a deal's dealTotal field.
 */
export function calculateDealTotal(
  lineItems: { totalAmount: Decimal | number }[],
): Decimal {
  const sum = lineItems.reduce(
    (acc, item) => acc + Number(item.totalAmount),
    0,
  );
  return new Decimal(sum);
}
