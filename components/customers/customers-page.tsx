"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Input } from "@/components/shared/input";
import { KpiCard } from "@/components/shared/kpi-card";
import { PageHeader } from "@/components/shared/page-header";
import { Select } from "@/components/shared/select";
import {
  DEAL_PROGRESS_OPTIONS,
  EXCEL_DEAL_COLUMN_LABELS,
} from "@/lib/deals/constants";
import { formatCurrency } from "@/lib/format";

type CustomerMasterRecord = {
  companyName: string;
  pic: string;
  contactTel: string | null;
  contactEmail: string | null;
  location: string | null;
  inquiry: string | null;
  brand: string | null;
  qty: number;
  amount: number;
  totalAmount: number;
  dealCount: number;
  ordersReceived: number;
  ordersReceivedValue: number;
  openPipelineValue: number;
  latestDealId: string | null;
};

type CustomerSummary = {
  customerCount: number;
  totalOrdersReceived: number;
  totalOrdersReceivedValue: number;
  totalOpenPipelineValue: number;
};

export function CustomersPage() {
  const [items, setItems] = useState<CustomerMasterRecord[]>([]);
  const [summary, setSummary] = useState<CustomerSummary | null>(null);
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
    setSummary(json.summary ?? null);
    setLoading(false);
  }, [search, progress]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchItems();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchItems]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Master Data"
        title="Customer Information"
        description="Compiled customer records with total orders received and open pipeline value."
      />

      {summary ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard label="Customers" value={summary.customerCount} />
          <KpiCard label="Orders Received" value={summary.totalOrdersReceived} />
          <KpiCard
            label="Received Value"
            value={formatCurrency(summary.totalOrdersReceivedValue)}
          />
          <KpiCard
            label="Open Pipeline"
            value={formatCurrency(summary.totalOpenPipelineValue)}
          />
        </div>
      ) : null}

      <div className="surface p-4">
        <div className="grid gap-3 md:grid-cols-2">
          <Input
            label="Search"
            placeholder="Company, PIC, email, brand..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Select
            label="Progress filter"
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

      <div className="surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th className="px-4 py-3">{EXCEL_DEAL_COLUMN_LABELS.companyName}</th>
                <th className="px-4 py-3">{EXCEL_DEAL_COLUMN_LABELS.pic}</th>
                <th className="px-4 py-3">{EXCEL_DEAL_COLUMN_LABELS.contactTel}</th>
                <th className="px-4 py-3">{EXCEL_DEAL_COLUMN_LABELS.contactEmail}</th>
                <th className="px-4 py-3">{EXCEL_DEAL_COLUMN_LABELS.location}</th>
                <th className="px-4 py-3">{EXCEL_DEAL_COLUMN_LABELS.inquiry}</th>
                <th className="px-4 py-3">{EXCEL_DEAL_COLUMN_LABELS.brand}</th>
                <th className="px-4 py-3 text-right">{EXCEL_DEAL_COLUMN_LABELS.qty}</th>
                <th className="px-4 py-3 text-right">{EXCEL_DEAL_COLUMN_LABELS.amount}</th>
                <th className="px-4 py-3 text-right">{EXCEL_DEAL_COLUMN_LABELS.totalAmount}</th>
                <th className="px-4 py-3 text-right">Orders Received</th>
                <th className="px-4 py-3 text-right">Received Value</th>
                <th className="px-4 py-3 text-right">Open Pipeline</th>
                <th className="px-4 py-3 text-right">Deals</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={14} className="px-4 py-8 text-center text-[var(--color-text-secondary)]">
                    Loading customer records...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={14} className="px-4 py-10 text-center text-[var(--color-text-secondary)]">
                    No customer records found. Import from Excel or create a deal.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.companyName}>
                    <td className="font-medium">
                      {item.latestDealId ? (
                        <Link
                          href={`/deals?deal=${item.latestDealId}`}
                          className="hover:text-[var(--color-accent)]"
                        >
                          {item.companyName}
                        </Link>
                      ) : (
                        item.companyName
                      )}
                    </td>
                    <td>{item.pic}</td>
                    <td className="text-[var(--color-text-secondary)]">
                      {item.contactTel ?? "—"}
                    </td>
                    <td className="text-[var(--color-text-secondary)]">
                      {item.contactEmail ?? "—"}
                    </td>
                    <td className="text-[var(--color-text-secondary)]">
                      {item.location ?? "—"}
                    </td>
                    <td className="max-w-xs truncate text-[var(--color-text-secondary)]">
                      {item.inquiry ?? "—"}
                    </td>
                    <td className="text-[var(--color-text-secondary)]">
                      {item.brand ?? "—"}
                    </td>
                    <td className="text-right tabular-nums">{item.qty}</td>
                    <td className="text-right tabular-nums">
                      {formatCurrency(item.amount)}
                    </td>
                    <td className="text-right font-medium tabular-nums">
                      {formatCurrency(item.totalAmount)}
                    </td>
                    <td className="text-right tabular-nums">{item.ordersReceived}</td>
                    <td className="text-right tabular-nums">
                      {formatCurrency(item.ordersReceivedValue)}
                    </td>
                    <td className="text-right tabular-nums">
                      {formatCurrency(item.openPipelineValue)}
                    </td>
                    <td className="text-right tabular-nums text-[var(--color-text-secondary)]">
                      {item.dealCount}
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
