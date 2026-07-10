"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Input } from "@/components/shared/input";
import { Select } from "@/components/shared/select";
import { SupplierStatusPill } from "@/components/shared/supplier-status-pill";
import { SUPPLIER_STATUS_LABELS, SUPPLIER_STATUS_OPTIONS } from "@/lib/deals/constants";
import type { SupplierStatus } from "@prisma/client";
import { formatDate } from "@/lib/format";

type SupplierItem = {
  id: string;
  dealId: string | null;
  dealCompany: string | null;
  supplierName: string;
  itemDescription: string;
  status: SupplierStatus;
  poNumber: string | null;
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
      <div>
        <h1 className="text-2xl font-semibold text-[var(--color-text-primary)]">
          Supplier Pipeline
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Track procurement status across all deals.
        </p>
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

      <div className="overflow-hidden rounded-xl border border-[var(--color-border-subtle)] bg-white shadow-[var(--shadow-md)]">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-secondary)] text-[11px] uppercase text-[var(--color-text-secondary)]">
            <tr>
              <th className="px-4 py-3">Supplier</th>
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Deal</th>
              <th className="px-4 py-3">Expected</th>
              <th className="px-4 py-3">Days in Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center">Loading...</td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-[var(--color-text-secondary)]">
                  No supplier pipeline items found.
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr
                  key={item.id}
                  className={`border-b border-[var(--color-border-subtle)] hover:bg-[var(--color-bg-tertiary)] ${item.isStuck ? "bg-[#FFF8E6]/30" : ""}`}
                >
                  <td className="px-4 py-3 font-medium">{item.supplierName}</td>
                  <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                    {item.itemDescription}
                  </td>
                  <td className="px-4 py-3">
                    <SupplierStatusPill status={item.status} />
                  </td>
                  <td className="px-4 py-3">
                    {item.dealId ? (
                      <Link
                        href={`/deals?deal=${item.dealId}`}
                        className="hover:text-[var(--color-accent)]"
                      >
                        {item.dealCompany}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3">{formatDate(item.expectedDeliveryDate)}</td>
                  <td className="px-4 py-3">
                    <span className={item.isStuck ? "font-medium text-[var(--color-warning)]" : ""}>
                      {item.daysInStatus}d{item.isStuck ? " ⚠" : ""}
                    </span>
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
