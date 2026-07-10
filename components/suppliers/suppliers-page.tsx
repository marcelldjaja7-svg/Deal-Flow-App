"use client";

import type { DealProgress, SupplierStatus } from "@prisma/client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { OperationsCrossNav } from "@/components/operations/operations-cross-nav";
import { Input } from "@/components/shared/input";
import { Select } from "@/components/shared/select";
import { StatusPill } from "@/components/shared/status-pill";
import { SupplierStatusPill } from "@/components/shared/supplier-status-pill";
import {
  PROCUREMENT_STATE_LABELS,
  type ProcurementState,
} from "@/lib/deals/procurement";
import { SUPPLIER_STATUS_LABELS, SUPPLIER_STATUS_OPTIONS } from "@/lib/deals/constants";
import { formatDate } from "@/lib/format";

type SupplierItem = {
  id: string;
  dealId: string | null;
  dealCompany: string | null;
  dealProgress: DealProgress | null;
  dealIsBacklogged: boolean;
  dealDeliveryEnd: string | null;
  procurementState: ProcurementState | null;
  supplierMasterId: string | null;
  supplierName: string;
  itemDescription: string;
  status: SupplierStatus;
  expectedDeliveryDate: string | null;
  daysInStatus: number;
  isStuck: boolean;
};

export function SuppliersPage() {
  const [items, setItems] = useState<SupplierItem[]>([]);
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({});
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    if (search) params.set("search", search);
    const response = await fetch(`/api/suppliers?${params}`);
    const json = await response.json();
    setItems(json.items ?? []);
    setStatusCounts(json.statusCounts ?? {});
    setLoading(false);
  }, [statusFilter, search]);

  useEffect(() => {
    void fetchItems();
  }, [fetchItems]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--color-text-primary)]">
            Supplier Pipeline
          </h1>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Procurement items linked to deals — same data as deal detail supplier
            sections.
          </p>
        </div>
        <OperationsCrossNav active="/suppliers" />
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        {(["waiting_quote", "po_issued", "on_delivery", "delivered"] as const).map(
          (status) => (
            <div
              key={status}
              className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-4 shadow-[var(--shadow-md)]"
            >
              <p className="text-xs text-[var(--color-text-secondary)]">
                {SUPPLIER_STATUS_LABELS[status]}
              </p>
              <p className="text-2xl font-semibold">{statusCounts[status] ?? 0}</p>
            </div>
          ),
        )}
      </div>

      <div className="grid gap-3 rounded-xl border border-[var(--color-border-subtle)] bg-white p-4 shadow-[var(--shadow-md)] md:grid-cols-3">
        <Input
          label="Search"
          placeholder="Supplier or item..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select
          label="Status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          options={[
            { value: "", label: "All statuses" },
            ...SUPPLIER_STATUS_OPTIONS.map((o) => ({ value: o.value, label: o.label })),
          ]}
        />
      </div>

      <div className="overflow-hidden surface">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-secondary)] text-[11px] uppercase text-[var(--color-text-secondary)]">
            <tr>
              <th className="px-4 py-3">Supplier</th>
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3">Procurement</th>
              <th className="px-4 py-3">Deal</th>
              <th className="px-4 py-3">Deal progress</th>
              <th className="px-4 py-3">Customer deadline</th>
              <th className="px-4 py-3">Expected</th>
              <th className="px-4 py-3">Days</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center">Loading...</td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-[var(--color-text-secondary)]">
                  No supplier pipeline items found.
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr
                  key={item.id}
                  className={`border-b border-[var(--color-border-subtle)] hover:bg-[var(--color-bg-tertiary)] ${item.isStuck ? "bg-[#FFF8E6]/30" : ""}`}
                >
                  <td className="px-4 py-3 font-medium">
                    {item.supplierMasterId ? (
                      <Link
                        href={`/supplier-directory`}
                        className="hover:text-[var(--color-accent)]"
                        title="Supplier directory"
                      >
                        {item.supplierName}
                      </Link>
                    ) : (
                      item.supplierName
                    )}
                  </td>
                  <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                    {item.itemDescription}
                  </td>
                  <td className="px-4 py-3">
                    <SupplierStatusPill status={item.status} />
                  </td>
                  <td className="px-4 py-3">
                    {item.dealId ? (
                      <div className="space-y-1">
                        <Link
                          href={`/deals?deal=${item.dealId}`}
                          className="font-medium hover:text-[var(--color-accent)]"
                        >
                          {item.dealCompany}
                        </Link>
                        {item.dealIsBacklogged ? (
                          <Link
                            href="/backlog"
                            className="inline-flex rounded bg-[#fff8e6] px-1.5 py-0.5 text-[10px] font-semibold text-[#9a6700]"
                          >
                            In backlog
                          </Link>
                        ) : null}
                      </div>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {item.dealProgress ? (
                      <StatusPill kind="progress" value={item.dealProgress} />
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                    {formatDate(item.dealDeliveryEnd)}
                  </td>
                  <td className="px-4 py-3">{formatDate(item.expectedDeliveryDate)}</td>
                  <td className="px-4 py-3">
                    <span className={item.isStuck ? "font-medium text-[var(--color-warning)]" : ""}>
                      {item.daysInStatus}d{item.isStuck ? " ⚠" : ""}
                    </span>
                    {item.procurementState ? (
                      <p className="mt-0.5 text-[10px] text-[var(--color-text-tertiary)]">
                        {PROCUREMENT_STATE_LABELS[item.procurementState]}
                      </p>
                    ) : null}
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
