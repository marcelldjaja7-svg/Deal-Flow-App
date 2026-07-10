"use client";

import type { DealProgress } from "@prisma/client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { OperationsCrossNav } from "@/components/operations/operations-cross-nav";
import { Input } from "@/components/shared/input";
import { Select } from "@/components/shared/select";
import { StatusPill } from "@/components/shared/status-pill";
import { DEAL_PROGRESS_OPTIONS } from "@/lib/deals/constants";
import type { SupplierPipelineRow } from "@/lib/deals/types";
import { formatCurrency } from "@/lib/format";

export function SuppliersPage() {
  const [rows, setRows] = useState<SupplierPipelineRow[]>([]);
  const [summary, setSummary] = useState({ rowCount: 0, supplierCount: 0, dealCount: 0 });
  const [search, setSearch] = useState("");
  const [dealProgress, setDealProgress] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (dealProgress) params.set("dealProgress", dealProgress);
    const response = await fetch(`/api/suppliers?${params}`);
    const json = await response.json();
    setRows(json.rows ?? []);
    setSummary(json.summary ?? { rowCount: 0, supplierCount: 0, dealCount: 0 });
    setLoading(false);
  }, [search, dealProgress]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchItems();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchItems]);

  const formatGpm = (value: number | null) =>
    value === null ? "—" : formatCurrency(value, "USD");

  const formatPercent = (value: number | null) =>
    value === null ? "—" : `${value.toFixed(1)}%`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--color-text-primary)]">
            Supplier Pipeline
          </h1>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Deals supplied per supplier — unit costs from Products master data; GPM
            calculated from sell price vs averaged unit cost.
          </p>
        </div>
        <OperationsCrossNav active="/suppliers" />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-4 shadow-[var(--shadow-md)]">
          <p className="text-xs text-[var(--color-text-secondary)]">Line items</p>
          <p className="text-2xl font-semibold">{summary.rowCount}</p>
        </div>
        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-4 shadow-[var(--shadow-md)]">
          <p className="text-xs text-[var(--color-text-secondary)]">Suppliers</p>
          <p className="text-2xl font-semibold">{summary.supplierCount}</p>
        </div>
        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-4 shadow-[var(--shadow-md)]">
          <p className="text-xs text-[var(--color-text-secondary)]">Deals</p>
          <p className="text-2xl font-semibold">{summary.dealCount}</p>
        </div>
      </div>

      <div className="grid gap-3 rounded-xl border border-[var(--color-border-subtle)] bg-white p-4 shadow-[var(--shadow-md)] md:grid-cols-2">
        <Input
          label="Search"
          placeholder="Supplier or category..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select
          label="Deal progress"
          value={dealProgress}
          onChange={(e) => setDealProgress(e.target.value)}
          options={[
            { value: "", label: "All progress" },
            ...DEAL_PROGRESS_OPTIONS.map((o) => ({ value: o.value, label: o.label })),
          ]}
        />
      </div>

      <div className="overflow-x-auto surface">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-secondary)] text-[11px] uppercase text-[var(--color-text-secondary)]">
            <tr>
              <th className="px-4 py-3">Supplier</th>
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3">Deal</th>
              <th className="px-4 py-3">Deal Progress</th>
              <th className="px-4 py-3 text-right">Unit Cost</th>
              <th className="px-4 py-3 text-right">Total Cost</th>
              <th className="px-4 py-3 text-right">Qty</th>
              <th className="px-4 py-3 text-right">Amount</th>
              <th className="px-4 py-3 text-right">Total Amount</th>
              <th className="px-4 py-3 text-right">GPM</th>
              <th className="px-4 py-3 text-right">GPM %</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={11} className="px-4 py-8 text-center">Loading...</td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={11} className="px-4 py-10 text-center text-[var(--color-text-secondary)]">
                  No supplier pipeline rows. Add suppliers to deals with matching categories.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={row.id}
                  className="border-b border-[var(--color-border-subtle)] hover:bg-[var(--color-bg-tertiary)]"
                >
                  <td className="px-4 py-3 font-medium">{row.supplierName}</td>
                  <td className="px-4 py-3">{row.itemName}</td>
                  <td className="px-4 py-3">
                    {row.dealId ? (
                      <Link
                        href={`/deals?deal=${row.dealId}`}
                        className="hover:text-[var(--color-accent)]"
                      >
                        {row.dealCompany}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {row.dealProgress ? (
                      <StatusPill kind="progress" value={row.dealProgress as DealProgress} />
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {row.unitCost !== null
                      ? formatCurrency(row.unitCost, row.currency)
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {row.totalCost !== null
                      ? formatCurrency(row.totalCost, row.currency)
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{row.qty}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {formatCurrency(row.amount, row.currency)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {formatCurrency(row.totalAmount, row.currency)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatGpm(row.gpm)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {formatPercent(row.gpmPercent)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
