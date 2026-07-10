"use client";

import type { DealProgress } from "@prisma/client";
import Link from "next/link";
import { Fragment, useCallback, useEffect, useState } from "react";

import { OperationsCrossNav } from "@/components/operations/operations-cross-nav";
import { Select } from "@/components/shared/select";
import { StatusPill } from "@/components/shared/status-pill";
import { PROCUREMENT_STATE_LABELS, type ProcurementState } from "@/lib/deals/procurement";
import { formatCurrency, formatDate } from "@/lib/format";

type SupplierRiskItem = {
  id: string;
  supplierName: string;
  itemDescription: string;
  status: string;
  reason: "eta_after_deadline" | "stuck";
};

type DeliveryItem = {
  id: string;
  companyName: string;
  brand: string | null;
  pic: string;
  deliveryEnd: string;
  progress: DealProgress;
  dealTotal: number;
  currency: string;
  daysRemaining: number;
  severity: "overdue" | "due_this_week" | "due_next_week";
  supplierRisk: SupplierRiskItem[];
  atRisk: boolean;
  procurementState: ProcurementState;
};

export function DeliveriesPage() {
  const [items, setItems] = useState<DeliveryItem[]>([]);
  const [summary, setSummary] = useState({
    overdue: 0,
    dueThisWeek: 0,
    dueNextWeek: 0,
    supplierAtRisk: 0,
  });
  const [windowDays, setWindowDays] = useState("14");
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    const response = await fetch(`/api/deliveries?window=${windowDays}`);
    const json = await response.json();
    setItems(json.items ?? []);
    setSummary(
      json.summary ?? {
        overdue: 0,
        dueThisWeek: 0,
        dueNextWeek: 0,
        supplierAtRisk: 0,
      },
    );
    setLoading(false);
  }, [windowDays]);

  useEffect(() => {
    void fetchItems();
  }, [fetchItems]);

  const severityRow = (severity: string) => {
    if (severity === "overdue") return "border-l-4 border-l-[var(--color-danger)]";
    if (severity === "due_this_week") return "border-l-4 border-l-[var(--color-warning)]";
    return "border-l-4 border-l-[var(--color-accent)]";
  };

  const riskLabel = (reason: SupplierRiskItem["reason"]) =>
    reason === "eta_after_deadline" ? "ETA after deadline" : "Stuck in status";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--color-text-primary)]">
            Upcoming Deliveries
          </h1>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Active deals with customer delivery deadlines — excludes backlogged
            deals; supplier risk rolls up from the same pipeline data.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <OperationsCrossNav active="/deliveries" />
          <Select
          label="Alert window"
          value={windowDays}
          onChange={(e) => setWindowDays(e.target.value)}
          options={[
            { value: "7", label: "7 days" },
            { value: "14", label: "14 days" },
            { value: "30", label: "30 days" },
          ]}
          className="w-36"
        />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-4 shadow-[var(--shadow-md)]">
          <p className="text-sm text-[var(--color-danger)]">Overdue</p>
          <p className="text-2xl font-semibold">{summary.overdue}</p>
        </div>
        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-4 shadow-[var(--shadow-md)]">
          <p className="text-sm text-[var(--color-warning)]">Due this week</p>
          <p className="text-2xl font-semibold">{summary.dueThisWeek}</p>
        </div>
        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-4 shadow-[var(--shadow-md)]">
          <p className="text-sm text-[var(--color-text-secondary)]">Due next week</p>
          <p className="text-2xl font-semibold">{summary.dueNextWeek}</p>
        </div>
        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-4 shadow-[var(--shadow-md)]">
          <p className="text-sm text-[var(--color-danger)]">Supplier at risk</p>
          <p className="text-2xl font-semibold">{summary.supplierAtRisk}</p>
        </div>
      </div>

      <div className="overflow-hidden surface">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-secondary)] text-[11px] uppercase text-[var(--color-text-secondary)]">
            <tr>
              <th className="px-4 py-3">Company</th>
              <th className="px-4 py-3">Brand</th>
              <th className="px-4 py-3">Delivery End</th>
              <th className="px-4 py-3">Days</th>
              <th className="px-4 py-3">Progress</th>
              <th className="px-4 py-3">Procurement</th>
              <th className="px-4 py-3">Risk</th>
              <th className="px-4 py-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-[var(--color-text-secondary)]">
                  Loading...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-[var(--color-text-secondary)]">
                  No upcoming deliveries in this window.
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <Fragment key={item.id}>
                  <tr
                    className={`border-b border-[var(--color-border-subtle)] hover:bg-[var(--color-bg-tertiary)] ${severityRow(item.severity)}`}
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={`/deals?deal=${item.id}`}
                        className="font-medium hover:text-[var(--color-accent)]"
                      >
                        {item.companyName}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                      {item.brand ?? "—"}
                    </td>
                    <td className="px-4 py-3">{formatDate(item.deliveryEnd)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          item.daysRemaining < 0
                            ? "text-[var(--color-danger)]"
                            : item.daysRemaining <= 7
                              ? "text-[var(--color-warning)]"
                              : ""
                        }
                      >
                        {item.daysRemaining < 0
                          ? `${Math.abs(item.daysRemaining)}d overdue`
                          : `${item.daysRemaining}d`}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill kind="progress" value={item.progress} />
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--color-text-secondary)]">
                      {PROCUREMENT_STATE_LABELS[item.procurementState]}
                      <Link
                        href={`/suppliers?search=${encodeURIComponent(item.companyName)}`}
                        className="mt-0.5 block text-[var(--color-accent)] hover:underline"
                      >
                        View suppliers
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      {item.atRisk ? (
                        <button
                          type="button"
                          className="text-xs font-medium text-[var(--color-danger)] underline"
                          onClick={() =>
                            setExpandedId((current) =>
                              current === item.id ? null : item.id,
                            )
                          }
                        >
                          {item.supplierRisk.length} supplier
                          {item.supplierRisk.length === 1 ? "" : "s"}
                        </button>
                      ) : (
                        <span className="text-xs text-[var(--color-text-tertiary)]">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-medium">
                      {formatCurrency(item.dealTotal, item.currency)}
                    </td>
                  </tr>
                  {expandedId === item.id && item.supplierRisk.length > 0 ? (
                    <tr className="bg-[var(--color-bg-secondary)]">
                      <td colSpan={8} className="px-4 py-3">
                        <ul className="space-y-1 text-xs text-[var(--color-text-secondary)]">
                          {item.supplierRisk.map((risk) => (
                            <li key={risk.id}>
                              <span className="font-medium text-[var(--color-text-primary)]">
                                {risk.supplierName}
                              </span>
                              {" · "}
                              {risk.itemDescription} — {riskLabel(risk.reason)}
                            </li>
                          ))}
                        </ul>
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
