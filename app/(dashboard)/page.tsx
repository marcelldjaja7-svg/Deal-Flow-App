import Link from "next/link";

import { KpiCard } from "@/components/shared/kpi-card";
import { getDashboardData } from "@/lib/dashboard/service";
import { formatCurrency, formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const data = await getDashboardData();

  const maxFunnel = Math.max(...data.pipelineFunnel.map((s) => s.count), 1);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-[var(--color-text-secondary)]">
          ERP Sales & Deals Tracker
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[var(--color-text-primary)]">
          Dashboard
        </h1>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Open Deals"
          value={data.kpis.openDeals.count}
          subtext={formatCurrency(data.kpis.openDeals.value)}
        />
        <KpiCard
          label="Won This Month"
          value={data.kpis.wonThisMonth.count}
          subtext={formatCurrency(data.kpis.wonThisMonth.value)}
        />
        <KpiCard
          label="Win Rate (90d)"
          value={`${data.kpis.winRate}%`}
        />
        <KpiCard
          label="Backlog"
          value={data.kpis.backlogCount}
          subtext="Blocked or deprioritized"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-5 shadow-[var(--shadow-md)]">
          <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
            Pipeline Funnel
          </h2>
          <div className="mt-4 space-y-3">
            {data.pipelineFunnel.length === 0 ? (
              <p className="text-sm text-[var(--color-text-secondary)]">
                No open deals in pipeline.
              </p>
            ) : (
              data.pipelineFunnel.map((stage) => (
                <div key={stage.stage}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="text-[var(--color-text-primary)]">
                      {stage.label}
                    </span>
                    <span className="text-[var(--color-text-secondary)]">
                      {stage.count} · {formatCurrency(stage.value)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--color-bg-tertiary)]">
                    <div
                      className="h-2 rounded-full bg-[var(--color-accent)]"
                      style={{ width: `${(stage.count / maxFunnel) * 100}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-5 shadow-[var(--shadow-md)]">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
              Upcoming Deliveries
            </h2>
            <Link
              href="/deliveries"
              className="text-sm text-[var(--color-accent)] hover:underline"
            >
              View all
            </Link>
          </div>
          <ul className="mt-4 space-y-3">
            {data.upcomingDeliveries.length === 0 ? (
              <li className="text-sm text-[var(--color-text-secondary)]">
                No deliveries in the next 14 days.
              </li>
            ) : (
              data.upcomingDeliveries.map((deal) => (
                <li
                  key={deal.id}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <div>
                    <Link
                      href={`/deals?deal=${deal.id}`}
                      className="font-medium text-[var(--color-text-primary)] hover:text-[var(--color-accent)]"
                    >
                      {deal.companyName}
                    </Link>
                    <p className="text-[var(--color-text-secondary)]">
                      {deal.brand ?? "—"} · {formatDate(deal.deliveryEnd)}
                    </p>
                  </div>
                  <span
                    className={
                      deal.daysRemaining !== null && deal.daysRemaining < 0
                        ? "text-[var(--color-danger)]"
                        : deal.daysRemaining !== null && deal.daysRemaining <= 7
                          ? "text-[var(--color-warning)]"
                          : "text-[var(--color-text-secondary)]"
                    }
                  >
                    {deal.daysRemaining !== null && deal.daysRemaining < 0
                      ? `${Math.abs(deal.daysRemaining)}d overdue`
                      : `${deal.daysRemaining}d`}
                  </span>
                </li>
              ))
            )}
          </ul>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-5 shadow-[var(--shadow-md)]">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
            Backlog Highlights
          </h2>
          <Link
            href="/backlog"
            className="text-sm text-[var(--color-accent)] hover:underline"
          >
            View all
          </Link>
        </div>
        <ul className="mt-4 space-y-3">
          {data.backlogHighlights.length === 0 ? (
            <li className="text-sm text-[var(--color-text-secondary)]">
              No items in backlog.
            </li>
          ) : (
            data.backlogHighlights.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 text-sm"
              >
                <div>
                  <Link
                    href={`/deals?deal=${item.dealId}`}
                    className="font-medium text-[var(--color-text-primary)] hover:text-[var(--color-accent)]"
                  >
                    {item.companyName}
                  </Link>
                  <p className="text-[var(--color-text-secondary)]">
                    {item.reason.replace(/_/g, " ")} · {item.priority}
                  </p>
                </div>
                <span className="text-[var(--color-text-tertiary)]">
                  {formatDate(item.followUpDate)}
                </span>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
