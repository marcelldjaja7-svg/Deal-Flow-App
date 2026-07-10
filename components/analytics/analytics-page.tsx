"use client";

import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/shared/button";
import { PageHeader } from "@/components/shared/page-header";
import { Select } from "@/components/shared/select";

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
  supplierScorecard: {
    supplierName: string;
    totalItems: number;
    linkedDeals: number;
  }[];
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
    <div className="space-y-8">
      <PageHeader
        eyebrow="Insights"
        title="Analytics"
        description="Pipeline velocity, win/loss, and supplier coverage."
        actions={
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
            <a href={`/api/analytics/export?format=html`}>
              <Button variant="ghost">Export HTML</Button>
            </a>
          </div>
        }
      />

      {data.bottleneck ? (
        <div className="rounded-[var(--radius-lg)] border border-amber-200/80 bg-amber-50/80 px-4 py-3 text-[13px]">
          <strong>Bottleneck:</strong> {data.bottleneck.label} — avg{" "}
          {data.bottleneck.avgDays} days in stage
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="surface p-5">
          <h2 className="text-base font-semibold">Pipeline Velocity</h2>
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

        <div className="surface p-5">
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

        <div className="surface p-5">
          <h2 className="text-base font-semibold">Win / Loss</h2>
          <p className="mt-2 text-3xl font-semibold">{data.winLoss.winRate}%</p>
          <p className="text-sm text-[var(--color-text-secondary)]">
            {data.winLoss.won} won · {data.winLoss.lost} no response
          </p>
          {data.winLoss.lostReasons.length > 0 ? (
            <div className="mt-4 space-y-2">
              {data.winLoss.lostReasons.map((r) => (
                <div key={r.label} className="flex justify-between text-sm">
                  <span>{r.label}</span>
                  <span>{r.count}</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div className="surface p-5">
        <h2 className="text-base font-semibold">Supplier Coverage</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-xs uppercase text-[var(--color-text-tertiary)]">
              <tr>
                <th className="pb-2 pr-4">Supplier</th>
                <th className="pb-2 pr-4">Pipeline rows</th>
                <th className="pb-2">Linked deals</th>
              </tr>
            </thead>
            <tbody>
              {data.supplierScorecard.map((s) => (
                <tr
                  key={s.supplierName}
                  className="border-t border-[var(--color-border-subtle)]"
                >
                  <td className="py-2 pr-4 font-medium">{s.supplierName}</td>
                  <td className="py-2 pr-4">{s.totalItems}</td>
                  <td className="py-2">{s.linkedDeals}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
