import Link from "next/link";

import { Button } from "@/components/shared/button";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [dealCount, openDeals] = await Promise.all([
    prisma.deal.count(),
    prisma.deal.count({ where: { status: "open", isBacklogged: false } }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-[var(--color-text-secondary)]">
          ERP Sales & Deals Tracker
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[var(--color-text-primary)]">
          Dashboard
        </h1>
        <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
          Monitor pipeline health and jump into active deal management.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-5 shadow-[var(--shadow-md)]">
          <p className="text-sm text-[var(--color-text-secondary)]">Total deals</p>
          <p className="mt-1 text-3xl font-semibold text-[var(--color-text-primary)]">
            {dealCount}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-5 shadow-[var(--shadow-md)]">
          <p className="text-sm text-[var(--color-text-secondary)]">Open pipeline</p>
          <p className="mt-1 text-3xl font-semibold text-[var(--color-text-primary)]">
            {openDeals}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-5 shadow-[var(--shadow-md)]">
          <p className="text-sm text-[var(--color-text-secondary)]">Quick action</p>
          <Link href="/deals" className="mt-3 inline-block">
            <Button>Open deals table</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
