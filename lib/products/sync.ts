import prisma from "@/lib/prisma";

import { findOrCreateProduct } from "@/lib/products/service";

export type CatalogSyncInput = {
  name: string;
  brand: string;
  sku?: string | null;
  category?: string | null;
  unitPrice?: number | null;
  currency?: string;
};

export async function linkLineItemToProduct(input: CatalogSyncInput): Promise<string> {
  return findOrCreateProduct({
    name: input.name,
    brand: input.brand,
    sku: input.sku,
    category: input.category,
    unitPrice: input.unitPrice,
    currency: input.currency,
  });
}

export async function syncLineItemToProduct(lineItemId: string) {
  const lineItem = await prisma.dealLineItem.findUnique({
    where: { id: lineItemId },
    include: { product: true },
  });

  if (!lineItem?.productId) return null;

  await prisma.productMaster.update({
    where: { id: lineItem.productId },
    data: {
      name: lineItem.itemName.trim(),
      brand: lineItem.brand.trim(),
      listPrice: lineItem.unitPrice,
      currency: lineItem.currency ?? "USD",
    },
  });

  return lineItem.productId;
}

export async function syncProductToLinkedLineItems(
  productId: string,
  fields: Partial<CatalogSyncInput>,
) {
  const product = await prisma.productMaster.findUnique({ where: { id: productId } });
  if (!product) return;

  const name = fields.name?.trim() ?? product.name;
  const brand = fields.brand?.trim() ?? product.brand;
  const currency = fields.currency ?? product.currency;

  await prisma.dealLineItem.updateMany({
    where: { productId },
    data: {
      itemName: name,
      brand,
      currency,
    },
  });
}
