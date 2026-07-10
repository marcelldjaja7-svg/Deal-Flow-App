"use client";

import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/shared/button";
import { Select } from "@/components/shared/select";
import { formatCurrency } from "@/lib/format";

type AnalyticsData = {
  periodDays: number;
  pipelineVelocity: {
    stage: string;
    label: string;
    avgDays: number;
    sampleSize: number;
  }[];
  bottleneck: { label: string; avgDays: number } | null;
  funnel: { label: string; count: number; value: number }[];
  winLoss: {
    won: number;
    lost: number;
    winRate: number;
    lostReasons: { label: string; count: number }[];
  };
  agingBuckets: { label: string; count: number }[];
  backlogAging: {
    companyName: string;
    daysInBacklog: number;
    priority: string;
  }[];
  supplierScorecard: {
    supplierName: string;
    totalItems: number;
    delivered: number;
    onTimePercent: number | null;
    avgQuoteDays: number | null;
    stuckCount: number;
  }[];
  stuckSuppliers: {
    supplierName: string;
    itemDescription: string;
    statusLabel: string;
    dealCompany: string | null;
    daysInStatus: number;
  }[];
  stuckThresholdDays: number;
};

function BarChart({
  items,
  valueKey,
  labelKey,
  formatValue,
}: {
  items: { [key: string]: string | number }[];
  valueKey: string;
  labelKey: string;
  formatValue?: (v: number) => string;
}) {
  const max = Math.max(...items.map((i) => Number(i[valueKey]) || 0), 1);
  return (
    <div className="space-y-2">
      {items.map((item) => {
        const value = Number(item[valueKey]) || 0;
        const pct = Math.round((value / max) * 100);
        return (
          <div key={String(item[labelKey])}>
            <div className="mb-1 flex justify-between text-xs">
              <span>{item[labelKey]}</span>
              <span className="text-[var(--color-text-secondary)]">
                {formatValue ? formatValue(value) : value}
              </span>
            </div>
            <div className="h-2 rounded-full bg-[var(--color-bg-tertiary)]">
              <div
                className="h-2 rounded-full bg-[var(--color-accent)]"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function AnalyticsPage() {
  const [period, setPeriod] = useState("90");
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const response = await fetch(`/api/analytics?period=${period}`);
    const json = await response.json();
    setData(json.data ?? null);
    setLoading(false);
  }, [period]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading || !data) {
    return (
      <p className="text-sm text-[var(--color-text-secondary)]">
        Loading analytics...
      </p>
    );
  }

  const velocityItems = data.pipelineVelocity.filter((r) => r.sampleSize > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold md:text-2xl">Analytics</h1>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Pipeline velocity, win/loss, backlog aging, and supplier performance.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <Select
            label="Period"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            options={[
              { value: "30", label: "Last 30 days" },
              { value: "90", label: "Last 90 days" },
              { value: "180", label: "Last 6 months" },
              { value: "365", label: "Last year" },
            ]}
          />
          <a href={`/api/analytics/export?period=${period}&format=pdf`}>
            <Button variant="secondary">Export PDF</Button>
          </a>
          <a href={`/api/analytics/export?period=${period}&format=html`}>
            <Button variant="ghost">Export HTML</Button>
          </a>
        </div>
      </div>

      {data.bottleneck ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm">
          <strong>Bottleneck:</strong> {data.bottleneck.label} — avg{" "}
          {data.bottleneck.avgDays} days in stage
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-5 shadow-[var(--shadow-md)]">
          <h2 className="text-base font-semibold">Pipeline Velocity</h2>
          <p className="mt-1 text-xs text-[var(--color-text-tertiary)]">
            Average days per stage (completed transitions)
          </p>
          <div className="mt-4">
            {velocityItems.length === 0 ? (
              <p className="text-sm text-[var(--color-text-secondary)]">
                Not enough stage history yet.
              </p>
            ) : (
              <BarChart
                items={velocityItems.map((r) => ({
                  label: r.label,
                  days: r.avgDays,
                }))}
                labelKey="label"
                valueKey="days"
                formatValue={(v) => `${v}d`}
              />
            )}
          </div>
        </div>

        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-5 shadow-[var(--shadow-md)]">
          <h2 className="text-base font-semibold">Open Pipeline Funnel</h2>
          <div className="mt-4">
            <BarChart
              items={data.funnel.filter((r) => r.count > 0).map((r) => ({
                label: r.label,
                count: r.count,
              }))}
              labelKey="label"
              valueKey="count"
            />
          </div>
        </div>

        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-5 shadow-[var(--shadow-md)]">
          <h2 className="text-base font-semibold">Win / Loss</h2>
          <p className="mt-2 text-3xl font-semibold">{data.winLoss.winRate}%</p>
          <p className="text-sm text-[var(--color-text-secondary)]">
            {data.winLoss.won} won · {data.winLoss.lost} lost
          </p>
          {data.winLoss.lostReasons.length > 0 ? (
            <div className="mt-4 space-y-2">
              {data.winLoss.lostReasons.map((r) => (
                <div
                  key={r.label}
                  className="flex justify-between text-sm"
                >
                  <span>{r.label}</span>
                  <span>{r.count}</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-5 shadow-[var(--shadow-md)]">
          <h2 className="text-base font-semibold">Backlog Aging</h2>
          <div className="mt-4">
            <BarChart
              items={data.agingBuckets.map((b) => ({
                label: b.label,
                count: b.count,
              }))}
              labelKey="label"
              valueKey="count"
            />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-5 shadow-[var(--shadow-md)]">
        <h2 className="text-base font-semibold">Supplier Performance Scorecard</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-xs uppercase text-[var(--color-text-tertiary)]">
              <tr>
                <th className="pb-2 pr-4">Supplier</th>
                <th className="pb-2 pr-4">Items</th>
                <th className="pb-2 pr-4">Delivered</th>
                <th className="pb-2 pr-4">On-time %</th>
                <th className="pb-2 pr-4">Avg Quote Days</th>
                <th className="pb-2">Stuck</th>
              </tr>
            </thead>
            <tbody>
              {data.supplierScorecard.map((s) => (
                <tr
                  key={s.supplierName}
                  className={`border-t border-[var(--color-border-subtle)] ${
                    s.stuckCount > 0 ? "bg-amber-50/50" : ""
                  }`}
                >
                  <td className="py-2 pr-4 font-medium">{s.supplierName}</td>
                  <td className="py-2 pr-4">{s.totalItems}</td>
                  <td className="py-2 pr-4">{s.delivered}</td>
                  <td className="py-2 pr-4">
                    {s.onTimePercent != null ? `${s.onTimePercent}%` : "—"}
                  </td>
                  <td className="py-2 pr-4">
                    {s.avgQuoteDays != null ? `${s.avgQuoteDays}d` : "—"}
                  </td>
                  <td className="py-2">
                    {s.stuckCount > 0 ? (
                      <span className="text-amber-700">{s.stuckCount}</span>
                    ) : (
                      "0"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {data.stuckSuppliers.length > 0 ? (
        <div className="rounded-xl border border-amber-200 bg-white p-5 shadow-[var(--shadow-md)]">
          <h2 className="text-base font-semibold">
            Suppliers Needing Attention (&gt;{data.stuckThresholdDays} days)
          </h2>
          <div className="mt-4 space-y-2">
            {data.stuckSuppliers.map((s) => (
              <div
                key={`${s.supplierName}-${s.itemDescription}`}
                className="flex flex-wrap justify-between gap-2 rounded-lg border border-[var(--color-border-subtle)] px-3 py-2 text-sm"
              >
                <span>
                  <strong>{s.supplierName}</strong> — {s.itemDescription}
                  {s.dealCompany ? ` (${s.dealCompany})` : ""}
                </span>
                <span className="text-amber-700">
                  {s.statusLabel} · {s.daysInStatus}d
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
