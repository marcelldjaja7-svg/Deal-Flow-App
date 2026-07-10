"use client";

import type { DealProgress } from "@prisma/client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Input } from "@/components/shared/input";
import { Select } from "@/components/shared/select";
import { StatusPill } from "@/components/shared/status-pill";
import {
  DEAL_PROGRESS_OPTIONS,
  EXCEL_DEAL_COLUMN_LABELS,
} from "@/lib/deals/constants";
import type { DealListItem } from "@/lib/deals/types";

export function CustomersPage() {
  const [items, setItems] = useState<DealListItem[]>([]);
  const [search, setSearch] = useState("");
  const [progress, setProgress] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (progress) params.set("progress", progress);
    const response = await fetch(`/api/customers?${params}`);
    const json = await response.json();
    setItems(json.data ?? []);
    setLoading(false);
  }, [search, progress]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchItems();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchItems]);

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-text-tertiary)]">
          Master Data
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-[var(--color-text-primary)]">
          Customer Information
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Customer contact and inquiry records aligned with your Excel workbook.
        </p>
      </div>

      <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-4 shadow-[var(--shadow-md)]">
        <div className="grid gap-3 md:grid-cols-2">
          <Input
            label="Search"
            placeholder="Company, PIC, email, brand..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Select
            label="Progress"
            value={progress}
            onChange={(event) => setProgress(event.target.value)}
            options={[
              { value: "", label: "All progress" },
              ...DEAL_PROGRESS_OPTIONS.map((option) => ({
                value: option.value,
                label: option.label,
              })),
            ]}
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-[var(--color-border-subtle)] bg-white shadow-[var(--shadow-md)]">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-secondary)] text-[11px] uppercase tracking-wide text-[var(--color-text-secondary)]">
              <tr>
                <th className="px-4 py-3">{EXCEL_DEAL_COLUMN_LABELS.companyName}</th>
                <th className="px-4 py-3">{EXCEL_DEAL_COLUMN_LABELS.pic}</th>
                <th className="px-4 py-3">{EXCEL_DEAL_COLUMN_LABELS.contactTel}</th>
                <th className="px-4 py-3">{EXCEL_DEAL_COLUMN_LABELS.contactEmail}</th>
                <th className="px-4 py-3">{EXCEL_DEAL_COLUMN_LABELS.location}</th>
                <th className="px-4 py-3">{EXCEL_DEAL_COLUMN_LABELS.inquiry}</th>
                <th className="px-4 py-3">{EXCEL_DEAL_COLUMN_LABELS.brand}</th>
                <th className="px-4 py-3">{EXCEL_DEAL_COLUMN_LABELS.progress}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-[var(--color-text-secondary)]">
                    Loading customer records...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-[var(--color-text-secondary)]">
                    No customer records found. Import from Excel or create a deal.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-[var(--color-border-subtle)] hover:bg-[var(--color-bg-tertiary)]"
                  >
                    <td className="px-4 py-3 font-medium">
                      <Link
                        href={`/deals?deal=${item.id}`}
                        className="hover:text-[var(--color-accent)]"
                      >
                        {item.companyName}
                      </Link>
                    </td>
                    <td className="px-4 py-3">{item.pic}</td>
                    <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                      {item.contactTel ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                      {item.contactEmail ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                      {item.location ?? "—"}
                    </td>
                    <td className="max-w-xs truncate px-4 py-3 text-[var(--color-text-secondary)]">
                      {item.inquiry ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                      {item.brand ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill kind="progress" value={item.progress as DealProgress} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
