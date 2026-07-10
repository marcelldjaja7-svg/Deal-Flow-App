import prisma from "@/lib/prisma";

export type SavedViewInput = {
  name: string;
  entityType: string;
  filters: Record<string, string>;
  sort: { field: string; order: string };
  columns?: string[];
};

export async function listSavedViews(entityType?: string) {
  return prisma.savedView.findMany({
    where: entityType ? { entityType } : undefined,
    orderBy: { createdAt: "asc" },
  });
}

export async function createSavedView(input: SavedViewInput) {
  return prisma.savedView.create({
    data: {
      name: input.name.trim(),
      entityType: input.entityType,
      filters: input.filters,
      sort: input.sort,
      columns: input.columns ?? [],
    },
  });
}

export async function deleteSavedView(id: string) {
  await prisma.savedView.delete({ where: { id } });
}

export async function seedDefaultSavedViews() {
  const existing = await prisma.savedView.count({ where: { entityType: "deals" } });
  if (existing > 0) return;

  const defaults: SavedViewInput[] = [
    {
      name: "Hot deals",
      entityType: "deals",
      filters: { status: "open", progress: "negotiation" },
      sort: { field: "dealTotal", order: "desc" },
    },
    {
      name: "Stuck at quoting",
      entityType: "deals",
      filters: { status: "open", progress: "quoting" },
      sort: { field: "updatedAt", order: "asc" },
    },
  ];

  for (const view of defaults) {
    await createSavedView(view);
  }
}
