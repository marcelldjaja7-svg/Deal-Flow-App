import Link from "next/link";

import {
  DashboardPanel,
  MonthBar,
  StatBar,
} from "@/components/dashboard/dashboard-panels";
import { EmailReportButton } from "@/components/dashboard/email-report-button";
import { KpiCard } from "@/components/shared/kpi-card";
import { StatusPill } from "@/components/shared/status-pill";
import {
  BACKLOG_REASON_LABELS,
  DEAL_PROGRESS_LABELS,
  SUPPLIER_STATUS_LABELS,
} from "@/lib/deals/constants";
import { getDashboardData } from "@/lib/dashboard/service";
import { formatCurrency, formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

function activityLabel(activity: {
  actionType: string;
  fieldName: string | null;
  oldValue: string | null;
  newValue: string | null;
}) {
  if (activity.actionType === "created") return "Deal created";
  if (activity.actionType === "note_added") return "Note added";
  if (activity.actionType === "status_change" && activity.fieldName) {
    const oldLabel =
      activity.fieldName === "progress" && activity.oldValue
        ? DEAL_PROGRESS_LABELS[
            activity.oldValue as keyof typeof DEAL_PROGRESS_LABELS
          ] ?? activity.oldValue
        : activity.oldValue;
    const newLabel =
      activity.fieldName === "progress" && activity.newValue
        ? DEAL_PROGRESS_LABELS[
            activity.newValue as keyof typeof DEAL_PROGRESS_LABELS
          ] ?? activity.newValue
        : activity.newValue;
    return `${activity.fieldName}: ${oldLabel} → ${newLabel}`;
  }
  return activity.newValue || "Deal updated";
}

export default async function DashboardPage() {
  const data = await getDashboardData();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[var(--color-text-secondary)]">
            ERP Sales & Deals Tracker
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[var(--color-text-primary)]">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Pipeline health, delivery risk, and items needing your attention.
          </p>
        </div>
        <EmailReportButton />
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
          subtext={`${data.kpis.won90d} won · ${data.kpis.lost90d} lost`}
        />
        <KpiCard
          label="Backlog"
          value={data.kpis.backlogCount}
          subtext="Blocked or deprioritized"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Avg Open Deal"
          value={formatCurrency(data.kpis.avgDealSize)}
          subtext="Per active opportunity"
        />
        <KpiCard
          label="Active Suppliers"
          value={data.kpis.activeSuppliers}
          subtext="Items not yet delivered"
        />
        <KpiCard
          label="Needs Attention"
          value={data.kpis.needsAttention}
          subtext={`${data.kpis.overdueActions} overdue follow-ups`}
        />
        <KpiCard
          label="In Delivery"
          value={data.kpis.inDelivery}
          subtext="Won or fulfillment stage"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <DashboardPanel title="Pipeline Funnel" className="xl:col-span-1">
          {data.pipelineFunnel.length === 0 ? (
            <p className="text-sm text-[var(--color-text-secondary)]">
              No open deals in pipeline.
            </p>
          ) : (
            <div className="space-y-3">
              {data.pipelineFunnel.map((stage) => (
                <StatBar
                  key={stage.stage}
                  label={stage.label}
                  value={stage.value}
                  displayValue={`${stage.count} · ${formatCurrency(stage.value)}`}
                  max={data.pipelineFunnelMax}
                />
              ))}
            </div>
          )}
        </DashboardPanel>

        <DashboardPanel title="Pipeline by Brand">
          {data.brandBreakdown.length === 0 ? (
            <p className="text-sm text-[var(--color-text-secondary)]">
              No brand data for open deals.
            </p>
          ) : (
            <div className="space-y-3">
              {data.brandBreakdown.map((brand) => (
                <StatBar
                  key={brand.brand}
                  label={brand.brand}
                  value={brand.value}
                  displayValue={`${brand.count} · ${formatCurrency(brand.value)}`}
                  max={data.brandMax}
                  tone="neutral"
                />
              ))}
            </div>
          )}
        </DashboardPanel>

        <DashboardPanel title="Won vs Lost (6 months)">
          <div className="mb-3 flex gap-4 text-xs text-[var(--color-text-secondary)]">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[var(--color-success)]" />
              Won
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[var(--color-danger)]" />
              Lost
            </span>
          </div>
          <div className="space-y-2">
            {data.wonLostTrend.map((month) => (
              <MonthBar
                key={month.label}
                label={month.label}
                won={month.won}
                lost={month.lost}
                max={data.trendMax}
              />
            ))}
          </div>
          {data.lostReasonBreakdown.length > 0 ? (
            <div className="mt-4 border-t border-[var(--color-border-subtle)] pt-4">
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-[var(--color-text-secondary)]">
                Loss reasons (90d)
              </p>
              <div className="flex flex-wrap gap-2">
                {data.lostReasonBreakdown.map((item) => (
                  <span
                    key={item.reason}
                    className="rounded-md bg-[var(--color-bg-secondary)] px-2 py-1 text-xs text-[var(--color-text-secondary)]"
                  >
                    {item.label} · {item.count}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </DashboardPanel>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <DashboardPanel title="Top Open Deals" href="/deals">
          {data.topDeals.length === 0 ? (
            <p className="text-sm text-[var(--color-text-secondary)]">
              No open deals yet.
            </p>
          ) : (
            <ul className="space-y-3">
              {data.topDeals.map((deal) => (
                <li
                  key={deal.id}
                  className="flex items-start justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/deals?deal=${deal.id}`}
                      className="font-medium text-[var(--color-text-primary)] hover:text-[var(--color-accent)]"
                    >
                      {deal.companyName}
                    </Link>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <StatusPill kind="progress" value={deal.progress} />
                      <span className="text-xs text-[var(--color-text-tertiary)]">
                        {deal.brand ?? "No brand"}
                      </span>
                    </div>
                  </div>
                  <span className="shrink-0 font-medium text-[var(--color-text-primary)]">
                    {formatCurrency(deal.dealTotal, deal.currency)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </DashboardPanel>

        <DashboardPanel title="Needs Attention" href="/deals">
          {data.needsAttention.length === 0 ? (
            <p className="text-sm text-[var(--color-text-secondary)]">
              All active deals are up to date.
            </p>
          ) : (
            <ul className="space-y-3">
              {data.needsAttention.map((deal) => (
                <li
                  key={deal.id}
                  className="flex items-start justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/deals?deal=${deal.id}`}
                      className="font-medium text-[var(--color-text-primary)] hover:text-[var(--color-accent)]"
                    >
                      {deal.companyName}
                    </Link>
                    <p className="mt-0.5 text-xs text-[var(--color-warning)]">
                      {deal.reason}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-[var(--color-text-tertiary)]">
                    {deal.nextActionDate
                      ? formatDate(deal.nextActionDate)
                      : formatDate(deal.updatedAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </DashboardPanel>

        <DashboardPanel title="Supplier Pipeline" href="/suppliers">
          <div className="mb-4 grid grid-cols-2 gap-2">
            {data.supplierBreakdown.map((item) => (
              <div
                key={item.status}
                className="rounded-lg bg-[var(--color-bg-secondary)] px-3 py-2"
              >
                <p className="text-lg font-semibold text-[var(--color-text-primary)]">
                  {item.count}
                </p>
                <p className="text-xs text-[var(--color-text-secondary)]">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
          {data.stuckSuppliers.length === 0 ? (
            <p className="text-sm text-[var(--color-text-secondary)]">
              No supplier items stuck over 7 days.
            </p>
          ) : (
            <ul className="space-y-2 border-t border-[var(--color-border-subtle)] pt-3">
              {data.stuckSuppliers.map((item) => (
                <li key={item.id} className="text-sm">
                  <p className="font-medium text-[var(--color-text-primary)]">
                    {item.supplierName}
                  </p>
                  <p className="text-xs text-[var(--color-text-secondary)]">
                    {item.dealCompany ?? "No deal"} · {item.daysInStatus}d in{" "}
                    {SUPPLIER_STATUS_LABELS[item.status]}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </DashboardPanel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <DashboardPanel title="Upcoming Follow-ups" href="/deals">
          <ul className="space-y-3">
            {data.upcomingFollowUps.length === 0 ? (
              <li className="text-sm text-[var(--color-text-secondary)]">
                No follow-ups scheduled in the next 14 days.
              </li>
            ) : (
              data.upcomingFollowUps.map((deal) => (
                <li
                  key={deal.id}
                  className="flex items-start justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/deals?deal=${deal.id}`}
                      className="font-medium text-[var(--color-text-primary)] hover:text-[var(--color-accent)]"
                    >
                      {deal.companyName}
                    </Link>
                    <p className="text-[var(--color-text-secondary)]">
                      {deal.nextActionNote ?? deal.brand ?? "—"}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-[var(--color-text-tertiary)]">
                    {deal.daysUntil === 0
                      ? "Today"
                      : deal.daysUntil === 1
                        ? "Tomorrow"
                        : `${deal.daysUntil}d`}
                  </span>
                </li>
              ))
            )}
          </ul>
        </DashboardPanel>

        <DashboardPanel title="Upcoming Deliveries" href="/deliveries">
          <ul className="space-y-3">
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
        </DashboardPanel>

        <DashboardPanel title="Backlog Highlights" href="/backlog">
          <ul className="space-y-3">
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
                      {BACKLOG_REASON_LABELS[item.reason]} · {item.priority}
                    </p>
                  </div>
                  <span className="text-[var(--color-text-tertiary)]">
                    {formatDate(item.followUpDate)}
                  </span>
                </li>
              ))
            )}
          </ul>
        </DashboardPanel>
      </div>

      <DashboardPanel title="Recent Activity" href="/deals">
        {data.recentActivity.length === 0 ? (
          <p className="text-sm text-[var(--color-text-secondary)]">
            No activity recorded yet.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--color-border-subtle)]">
            {data.recentActivity.map((activity) => (
              <li
                key={activity.id}
                className="flex flex-wrap items-start justify-between gap-3 py-3 text-sm first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <Link
                    href={`/deals?deal=${activity.dealId}`}
                    className="font-medium text-[var(--color-text-primary)] hover:text-[var(--color-accent)]"
                  >
                    {activity.companyName}
                  </Link>
                  <p className="mt-0.5 text-[var(--color-text-secondary)]">
                    {activityLabel(activity)}
                  </p>
                </div>
                <span className="shrink-0 text-xs text-[var(--color-text-tertiary)]">
                  {formatDate(activity.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </DashboardPanel>
    </div>
  );
}
