import prisma from "@/lib/prisma";

export type SupplierMasterInput = {
  companyName: string;
  pic?: string | null;
  contactTel?: string | null;
  contactEmail?: string | null;
  location?: string | null;
  inquiry?: string | null;
  brand?: string | null;
  notes?: string | null;
};

function aggregatePipelineItems(
  companyName: string,
  pipelineItems: {
    supplierName: string;
    category: string;
    poNumber: string | null;
    dealId: string | null;
  }[],
) {
  const items = pipelineItems.filter(
    (item) => item.supplierName.trim().toLowerCase() === companyName.trim().toLowerCase(),
  );

  return {
    pipelineItemCount: items.length,
    linkedDeals: new Set(items.map((item) => item.dealId).filter(Boolean)).size,
    linkedDealIds: [
      ...new Set(
        items.map((item) => item.dealId).filter((id): id is string => !!id),
      ),
    ],
    categories: [...new Set(items.map((item) => item.category).filter(Boolean))],
    poNumbers: [
      ...new Set(
        items.map((item) => item.poNumber?.trim()).filter((value): value is string => !!value),
      ),
    ],
  };
}

function serializeSupplierMaster(
  record: {
    id: string;
    companyName: string;
    pic: string | null;
    contactTel: string | null;
    contactEmail: string | null;
    location: string | null;
    inquiry: string | null;
    brand: string | null;
    notes: string | null;
    createdAt: Date;
    updatedAt: Date;
  },
  analytics: ReturnType<typeof aggregatePipelineItems>,
) {
  return {
    id: record.id,
    companyName: record.companyName,
    pic: record.pic,
    contactTel: record.contactTel,
    contactEmail: record.contactEmail,
    location: record.location,
    inquiry: record.inquiry,
    brand: record.brand,
    notes: record.notes,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    ...analytics,
    poNumber: analytics.poNumbers[0] ?? null,
  };
}

export async function listSupplierMasters(filters?: { search?: string }) {
  const where: Record<string, unknown> = {};

  if (filters?.search?.trim()) {
    const search = filters.search.trim();
    where.OR = [
      { companyName: { contains: search } },
      { pic: { contains: search } },
      { contactEmail: { contains: search } },
      { contactTel: { contains: search } },
      { location: { contains: search } },
      { brand: { contains: search } },
      { inquiry: { contains: search } },
    ];
  }

  const [records, pipelineItems] = await Promise.all([
    prisma.supplierMaster.findMany({
      where,
      orderBy: { companyName: "asc" },
    }),
    prisma.supplierPipelineItem.findMany({
      select: {
        supplierName: true,
        category: true,
        poNumber: true,
        dealId: true,
      },
    }),
  ]);

  const data = records.map((record) =>
    serializeSupplierMaster(
      record,
      aggregatePipelineItems(record.companyName, pipelineItems),
    ),
  );

  const summary = {
    supplierCount: data.length,
    totalPipelineItems: data.reduce((sum, row) => sum + row.pipelineItemCount, 0),
    totalLinkedDeals: data.reduce((sum, row) => sum + row.linkedDeals, 0),
  };

  return { data, summary };
}

export async function createSupplierMaster(input: SupplierMasterInput) {
  if (!input.companyName?.trim()) {
    return {
      success: false as const,
      errors: { companyName: "Company name is required" },
    };
  }

  const record = await prisma.supplierMaster.create({
    data: {
      companyName: input.companyName.trim(),
      pic: input.pic?.trim() || null,
      contactTel: input.contactTel?.trim() || null,
      contactEmail: input.contactEmail?.trim() || null,
      location: input.location?.trim() || null,
      inquiry: input.inquiry?.trim() || null,
      brand: input.brand?.trim() || null,
      notes: input.notes?.trim() || null,
    },
  });

  const pipelineItems = await prisma.supplierPipelineItem.findMany({
    select: {
      supplierName: true,
      category: true,
      poNumber: true,
      dealId: true,
    },
  });

  return {
    success: true as const,
    data: serializeSupplierMaster(
      record,
      aggregatePipelineItems(record.companyName, pipelineItems),
    ),
  };
}

export async function updateSupplierMaster(
  id: string,
  input: Partial<SupplierMasterInput>,
) {
  const existing = await prisma.supplierMaster.findUnique({ where: { id } });
  if (!existing) {
    return { success: false as const, errors: { general: "Supplier not found" } };
  }

  const record = await prisma.supplierMaster.update({
    where: { id },
    data: {
      companyName: input.companyName?.trim() ?? existing.companyName,
      pic: input.pic !== undefined ? input.pic?.trim() || null : existing.pic,
      contactTel:
        input.contactTel !== undefined
          ? input.contactTel?.trim() || null
          : existing.contactTel,
      contactEmail:
        input.contactEmail !== undefined
          ? input.contactEmail?.trim() || null
          : existing.contactEmail,
      location:
        input.location !== undefined
          ? input.location?.trim() || null
          : existing.location,
      inquiry:
        input.inquiry !== undefined ? input.inquiry?.trim() || null : existing.inquiry,
      brand: input.brand !== undefined ? input.brand?.trim() || null : existing.brand,
      notes: input.notes !== undefined ? input.notes?.trim() || null : existing.notes,
    },
  });

  const pipelineItems = await prisma.supplierPipelineItem.findMany({
    select: {
      supplierName: true,
      category: true,
      poNumber: true,
      dealId: true,
    },
  });

  return {
    success: true as const,
    data: serializeSupplierMaster(
      record,
      aggregatePipelineItems(record.companyName, pipelineItems),
    ),
  };
}

export async function deleteSupplierMaster(id: string) {
  const existing = await prisma.supplierMaster.findUnique({ where: { id } });
  if (!existing) {
    return { success: false as const, errors: { general: "Supplier not found" } };
  }

  await prisma.supplierMaster.delete({ where: { id } });
  return { success: true as const };
}

export async function findOrCreateSupplier(input: {
  companyName: string;
}): Promise<string> {
  const companyName = input.companyName.trim();
  const normalized = companyName.toLowerCase();

  const candidates = await prisma.supplierMaster.findMany({
    select: { id: true, companyName: true },
  });

  const match = candidates.find(
    (supplier) => supplier.companyName.trim().toLowerCase() === normalized,
  );

  if (match) return match.id;

  const created = await prisma.supplierMaster.create({
    data: { companyName },
  });

  return created.id;
}
