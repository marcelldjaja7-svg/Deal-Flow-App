import { Suspense } from "react";

import { DealsPage } from "@/components/deals/deals-page";
import { DealProgress, DealStatus } from "@prisma/client";

import { SORTABLE_DEAL_FIELDS } from "@/lib/deals/constants";
import { listDeals } from "@/lib/deals/service";
import type { SortableDealField } from "@/lib/deals/constants";

export const dynamic = "force-dynamic";

type DealsRouteProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function getParam(
  params: Record<string, string | string[] | undefined>,
  key: string,
) {
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

export default async function DealsRoute({ searchParams }: DealsRouteProps) {
  const params = await searchParams;
  const sort = getParam(params, "sort");
  const progress = getParam(params, "progress");
  const status = getParam(params, "status");

  const initialData = await listDeals({
    search: getParam(params, "search"),
    progress:
      progress && Object.values(DealProgress).includes(progress as DealProgress)
        ? (progress as DealProgress)
        : undefined,
    status:
      status && Object.values(DealStatus).includes(status as DealStatus)
        ? (status as DealStatus)
        : undefined,
    sort:
      sort && SORTABLE_DEAL_FIELDS.includes(sort as SortableDealField)
        ? (sort as SortableDealField)
        : undefined,
    order: getParam(params, "order") === "asc" ? "asc" : "desc",
    page: Number(getParam(params, "page") ?? "1"),
    pageSize: Number(getParam(params, "pageSize") ?? "25"),
  });

  return (
    <Suspense fallback={<div className="text-sm text-[var(--color-text-secondary)]">Loading deals...</div>}>
      <DealsPage initialData={initialData} />
    </Suspense>
  );
}
