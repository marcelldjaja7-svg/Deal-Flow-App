import type { SupplierStatus } from "@prisma/client";

import prisma from "@/lib/prisma";

import { SUPPLIER_STATUS_LABELS } from "@/lib/deals/constants";

export type SupplierMasterInput = {
  companyName: string;
  pic?: string | null;
  contactTel?: string | null;
  contactEmail?: string | null;
  location?: string | null;
  inquiry?: string | null;
  brand?: string | null;
  progress?: SupplierStatus;
  notes?: string | null;
};

function serializeSupplierMaster(record: {
  id: string;
  companyName: string;
  pic: string | null;
  contactTel: string | null;
  contactEmail: string | null;
  location: string | null;
  inquiry: string | null;
  brand: string | null;
  progress: SupplierStatus;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: record.id,
    companyName: record.companyName,
    pic: record.pic,
    contactTel: record.contactTel,
    contactEmail: record.contactEmail,
    location: record.location,
    inquiry: record.inquiry,
    brand: record.brand,
    progress: record.progress,
    progressLabel: SUPPLIER_STATUS_LABELS[record.progress],
    notes: record.notes,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export async function listSupplierMasters(filters?: {
  search?: string;
  progress?: SupplierStatus;
}) {
  const where: Record<string, unknown> = {};

  if (filters?.progress) {
    where.progress = filters.progress;
  }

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

  const records = await prisma.supplierMaster.findMany({
    where,
    orderBy: { companyName: "asc" },
  });

  return records.map(serializeSupplierMaster);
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
      progress: input.progress ?? "waiting_quote",
      notes: input.notes?.trim() || null,
    },
  });

  return { success: true as const, data: serializeSupplierMaster(record) };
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
      progress: input.progress ?? existing.progress,
      notes: input.notes !== undefined ? input.notes?.trim() || null : existing.notes,
    },
  });

  return { success: true as const, data: serializeSupplierMaster(record) };
}

export async function deleteSupplierMaster(id: string) {
  const existing = await prisma.supplierMaster.findUnique({ where: { id } });
  if (!existing) {
    return { success: false as const, errors: { general: "Supplier not found" } };
  }

  await prisma.supplierMaster.delete({ where: { id } });
  return { success: true as const };
}
