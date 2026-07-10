import prisma from "@/lib/prisma";

import { syncProductToLinkedLineItems } from "./sync";

export type ProductMasterInput = {
  sku?: string | null;
  name: string;
  brand: string;
  category?: string | null;
  description?: string | null;
  unitOfMeasure?: string;
  listPrice?: number | null;
  costPrice?: number | null;
  currency?: string;
  isActive?: boolean;
  notes?: string | null;
};

function aggregateSales(
  productId: string,
  lineItems: {
    productId: string | null;
    itemName: string;
    brand: string;
    qty: { toString(): string };
    totalAmount: { toString(): string };
    deal: { progress: string; companyName: string };
  }[],
) {
  const items = lineItems.filter((item) => item.productId === productId);

  const activeItems = items.filter((item) =>
    !["delivered", "lost"].includes(item.deal.progress),
  );

  const wonItems = items.filter((item) =>
    ["order_received", "on_delivery", "delivered"].includes(item.deal.progress),
  );

  return {
    timesSold: items.length,
    totalQtySold: items.reduce((sum, item) => sum + Number(item.qty), 0),
    totalRevenue: items.reduce(
      (sum, item) => sum + Number(item.totalAmount),
      0,
    ),
    activeDeals: new Set(activeItems.map((item) => item.deal.companyName)).size,
    wonDeals: new Set(wonItems.map((item) => item.deal.companyName)).size,
  };
}

function serializeProduct(
  record: {
    id: string;
    sku: string | null;
    name: string;
    brand: string;
    category: string | null;
    description: string | null;
    unitOfMeasure: string;
    listPrice: { toString(): string } | null;
    costPrice: { toString(): string } | null;
    currency: string;
    isActive: boolean;
    notes: string | null;
    createdAt: Date;
    updatedAt: Date;
  },
  sales: ReturnType<typeof aggregateSales>,
) {
  return {
    id: record.id,
    sku: record.sku,
    name: record.name,
    brand: record.brand,
    category: record.category,
    description: record.description,
    unitOfMeasure: record.unitOfMeasure,
    listPrice: record.listPrice ? Number(record.listPrice) : null,
    costPrice: record.costPrice ? Number(record.costPrice) : null,
    currency: record.currency,
    isActive: record.isActive,
    notes: record.notes,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    ...sales,
  };
}

export async function listProductMasterData(options?: {
  search?: string;
  category?: string;
  activeOnly?: boolean;
}) {
  const where = {
    ...(options?.activeOnly ? { isActive: true } : {}),
    ...(options?.category ? { category: options.category } : {}),
    ...(options?.search
      ? {
          OR: [
            { name: { contains: options.search } },
            { brand: { contains: options.search } },
            { sku: { contains: options.search } },
            { category: { contains: options.search } },
          ],
        }
      : {}),
  };

  const [products, lineItems] = await Promise.all([
    prisma.productMaster.findMany({
      where,
      orderBy: [{ brand: "asc" }, { name: "asc" }],
    }),
    prisma.dealLineItem.findMany({
      select: {
        productId: true,
        itemName: true,
        brand: true,
        qty: true,
        totalAmount: true,
        deal: { select: { progress: true, companyName: true } },
      },
    }),
  ]);

  const serialized = products.map((product) =>
    serializeProduct(product, aggregateSales(product.id, lineItems)),
  );

  const summary = {
    productCount: serialized.length,
    activeProducts: serialized.filter((p) => p.isActive).length,
    totalRevenue: serialized.reduce((sum, p) => sum + p.totalRevenue, 0),
    totalQtySold: serialized.reduce((sum, p) => sum + p.totalQtySold, 0),
    topSeller: serialized.reduce(
      (best, product) =>
        product.totalQtySold > (best?.totalQtySold ?? 0) ? product : best,
      null as (typeof serialized)[number] | null,
    ),
  };

  return { data: serialized, summary };
}

export async function createProductMaster(input: ProductMasterInput) {
  const record = await prisma.productMaster.create({
    data: {
      sku: input.sku?.trim() || null,
      name: input.name.trim(),
      brand: input.brand.trim(),
      category: input.category?.trim() || null,
      description: input.description?.trim() || null,
      unitOfMeasure: input.unitOfMeasure?.trim() || "pcs",
      listPrice: input.listPrice ?? null,
      costPrice: input.costPrice ?? null,
      currency: input.currency ?? "USD",
      isActive: input.isActive ?? true,
      notes: input.notes?.trim() || null,
    },
  });

  return serializeProduct(record, {
    timesSold: 0,
    totalQtySold: 0,
    totalRevenue: 0,
    activeDeals: 0,
    wonDeals: 0,
  });
}

export async function updateProductMaster(
  id: string,
  input: Partial<ProductMasterInput>,
) {
  const record = await prisma.productMaster.update({
    where: { id },
    data: {
      ...(input.sku !== undefined ? { sku: input.sku?.trim() || null } : {}),
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.brand !== undefined ? { brand: input.brand.trim() } : {}),
      ...(input.category !== undefined
        ? { category: input.category?.trim() || null }
        : {}),
      ...(input.description !== undefined
        ? { description: input.description?.trim() || null }
        : {}),
      ...(input.unitOfMeasure !== undefined
        ? { unitOfMeasure: input.unitOfMeasure.trim() || "pcs" }
        : {}),
      ...(input.listPrice !== undefined ? { listPrice: input.listPrice } : {}),
      ...(input.costPrice !== undefined ? { costPrice: input.costPrice } : {}),
      ...(input.currency !== undefined ? { currency: input.currency } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(input.notes !== undefined
        ? { notes: input.notes?.trim() || null }
        : {}),
    },
  });

  const lineItems = await prisma.dealLineItem.findMany({
    where: { productId: id },
    select: {
      productId: true,
      itemName: true,
      brand: true,
      qty: true,
      totalAmount: true,
      deal: { select: { progress: true, companyName: true } },
    },
  });

  await syncProductToLinkedLineItems(id, {
    name: record.name,
    brand: record.brand,
    sku: record.sku,
    category: record.category,
    currency: record.currency,
    unitPrice: record.listPrice ? Number(record.listPrice) : null,
  });

  return serializeProduct(record, aggregateSales(id, lineItems));
}

export async function deleteProductMaster(id: string) {
  await prisma.productMaster.delete({ where: { id } });
}

export async function findProductBySkuOrName(sku?: string, name?: string) {
  if (sku?.trim()) {
    const bySku = await prisma.productMaster.findUnique({
      where: { sku: sku.trim() },
    });
    if (bySku) return bySku;
  }
  if (name?.trim()) {
    return prisma.productMaster.findFirst({
      where: {
        name: { equals: name.trim() },
        brand: undefined,
      },
    });
  }
  return null;
}

function normalizeProductKey(name: string, brand: string) {
  return `${name.trim().toLowerCase()}::${brand.trim().toLowerCase()}`;
}

export async function findOrCreateProduct(input: {
  name: string;
  brand: string;
  unitPrice?: number | null;
  currency?: string;
  sku?: string | null;
  category?: string | null;
}): Promise<string> {
  const name = input.name.trim();
  const brand = input.brand.trim();
  const sku = input.sku?.trim() || null;
  const category = input.category?.trim() || null;

  if (sku) {
    const bySku = await prisma.productMaster.findUnique({ where: { sku } });
    if (bySku) {
      await prisma.productMaster.update({
        where: { id: bySku.id },
        data: {
          name,
          brand,
          category: category ?? bySku.category,
          listPrice: input.unitPrice ?? bySku.listPrice,
          currency: input.currency ?? bySku.currency,
        },
      });
      return bySku.id;
    }
  }

  const candidates = await prisma.productMaster.findMany({
    select: { id: true, name: true, brand: true },
  });

  const targetKey = normalizeProductKey(name, brand);
  const match = candidates.find(
    (product) => normalizeProductKey(product.name, product.brand) === targetKey,
  );

  if (match) {
    await prisma.productMaster.update({
      where: { id: match.id },
      data: {
        sku: sku ?? undefined,
        name,
        brand,
        category: category ?? undefined,
        listPrice: input.unitPrice ?? undefined,
        currency: input.currency ?? undefined,
      },
    });
    return match.id;
  }

  const created = await prisma.productMaster.create({
    data: {
      sku,
      name,
      brand,
      category,
      listPrice: input.unitPrice ?? null,
      currency: input.currency ?? "USD",
      isActive: true,
    },
  });

  return created.id;
}
