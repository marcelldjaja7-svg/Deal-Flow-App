import type { Prisma } from "@prisma/client";

import prisma from "@/lib/prisma";

/** Active BacklogItem is source of truth; isBacklogged is the cache. */
export async function assertBacklogConsistency(
  dealId: string,
  tx?: Prisma.TransactionClient,
) {
  const client = tx ?? prisma;
  const [deal, activeItem] = await Promise.all([
    client.deal.findUnique({
      where: { id: dealId },
      select: { isBacklogged: true },
    }),
    client.backlogItem.findFirst({
      where: { dealId, resolvedAt: null },
      select: { id: true },
    }),
  ]);

  if (!deal) return;

  const shouldBeBacklogged = Boolean(activeItem);
  if (deal.isBacklogged !== shouldBeBacklogged) {
    await client.deal.update({
      where: { id: dealId },
      data: { isBacklogged: shouldBeBacklogged },
    });
  }
}
