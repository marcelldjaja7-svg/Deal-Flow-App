"use client";

import { useState } from "react";

import { Button } from "@/components/shared/button";
import { StatusPill } from "@/components/shared/status-pill";
import {
  EXCEL_DEAL_COLUMN_LABELS,
  SORTABLE_DEAL_FIELDS,
} from "@/lib/deals/constants";
import { dealListItemCanFinish, isDealFinished } from "@/lib/deals/finish-utils";
import type { DealListItem } from "@/lib/deals/types";
import { formatCurrency } from "@/lib/format";

type DealsTableProps = {
  deals: DealListItem[];
  isLoading: boolean;
  selectedIds: string[];
  sortField: string;
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: () => void;
  onSort: (field: (typeof SORTABLE_DEAL_FIELDS)[number]) => void;
  sortIndicator: (field: string) => string;
  onOpenDetail: (deal: DealListItem) => void;
  onEdit: (deal: DealListItem) => void;
  onOpenCreate: () => void;
  onDelete: (deal: DealListItem) => void;
  onMarkFinished: (deal: DealListItem, finished: boolean) => void;
  finishingId?: string | null;
};

const NUMBER_FORMAT = new Intl.NumberFormat("en-US");

function LineItemsCell({ deal }: { deal: DealListItem }) {
  const [open, setOpen] = useState(false);
  const items = deal.lineItems;

  if (items.length === 0) {
    return <span className="text-[var(--color-text-tertiary)]">No items</span>;
  }

  const brands = Array.from(new Set(items.map((item) => item.brand))).filter(Boolean);
  const summaryLabel =
    items.length === 1
      ? `${items[0].brand} · ${items[0].itemName}`
      : `${items.length} items · ${brands.slice(0, 2).join(", ")}${brands.length > 2 ? "…" : ""}`;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex max-w-[220px] items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-bg-primary)] px-2 py-1 text-left text-[12px] text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-accent)]"
      >
        <span className="truncate">{summaryLabel}</span>
        <svg
          viewBox="0 0 20 20"
          className={`h-3.5 w-3.5 shrink-0 text-[var(--color-text-tertiary)] transition-transform ${open ? "rotate-180" : ""}`}
          fill="currentColor"
          aria-hidden
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.06l3.71-3.83a.75.75 0 111.08 1.04l-4.25 4.39a.75.75 0 01-1.08 0L5.21 8.27a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {open ? (
        <>
          <button
            type="button"
            aria-label="Close line items"
            className="fixed inset-0 z-10 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div className="absolute left-0 top-full z-20 mt-1 w-[280px] overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-primary)] shadow-[var(--shadow-lg)]">
            <div className="max-h-64 overflow-y-auto">
              <table className="w-full text-left text-[12px]">
                <thead className="bg-[var(--color-bg-muted)] text-[10px] uppercase tracking-wide text-[var(--color-text-secondary)]">
                  <tr>
                    <th className="px-2.5 py-1.5">Brand / Item</th>
                    <th className="px-2.5 py-1.5 text-right">Qty</th>
                    <th className="px-2.5 py-1.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, index) => (
                    <tr
                      key={item.id ?? index}
                      className="border-t border-[var(--color-border-subtle)]"
                    >
                      <td className="px-2.5 py-1.5">
                        <span className="font-medium text-[var(--color-text-primary)]">
                          {item.brand}
                        </span>
                        <span className="block text-[var(--color-text-secondary)]">
                          {item.itemName}
                        </span>
                      </td>
                      <td className="px-2.5 py-1.5 text-right tabular-nums">
                        {NUMBER_FORMAT.format(item.qty)}
                      </td>
                      <td className="px-2.5 py-1.5 text-right tabular-nums">
                        {formatCurrency(item.totalAmount, deal.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-muted)] px-2.5 py-1.5 text-[12px] font-medium">
              <span className="text-[var(--color-text-secondary)]">Total</span>
              <span className="tabular-nums">
                {formatCurrency(deal.totalAmount, deal.currency)}
              </span>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

export function DealsTable({
  deals,
  isLoading,
  selectedIds,
  sortField,
  onToggleSelect,
  onToggleSelectAll,
  onSort,
  sortIndicator,
  onOpenDetail,
  onEdit,
  onOpenCreate,
  onDelete,
  onMarkFinished,
  finishingId = null,
}: DealsTableProps) {
  const headers: { field: string; label: string; sortable?: boolean; align?: "right" }[] = [
    { field: "companyName", label: EXCEL_DEAL_COLUMN_LABELS.companyName, sortable: true },
    { field: "pic", label: EXCEL_DEAL_COLUMN_LABELS.pic, sortable: true },
    { field: "contactTel", label: EXCEL_DEAL_COLUMN_LABELS.contactTel },
    { field: "contactEmail", label: EXCEL_DEAL_COLUMN_LABELS.contactEmail },
    { field: "location", label: EXCEL_DEAL_COLUMN_LABELS.location },
    { field: "inquiry", label: EXCEL_DEAL_COLUMN_LABELS.inquiry },
    { field: "lineItems", label: "Line Items" },
    { field: "qty", label: EXCEL_DEAL_COLUMN_LABELS.qty, align: "right" },
    { field: "amount", label: EXCEL_DEAL_COLUMN_LABELS.amount, align: "right" },
    { field: "totalAmount", label: EXCEL_DEAL_COLUMN_LABELS.totalAmount, align: "right" },
    { field: "progress", label: EXCEL_DEAL_COLUMN_LABELS.progress, sortable: true },
    { field: "poNumber", label: EXCEL_DEAL_COLUMN_LABELS.poNumber },
    { field: "deliveryStatus", label: EXCEL_DEAL_COLUMN_LABELS.deliveryStatus },
    { field: "markFinished", label: "Mark as Finished" },
  ];

  return (
    <div className="overflow-x-auto">
      <table className="data-table">
        <thead>
          <tr>
            <th>
              <input
                aria-label="Select all deals"
                checked={deals.length > 0 && selectedIds.length === deals.length}
                onChange={onToggleSelectAll}
                type="checkbox"
              />
            </th>
            {headers.map(({ field, label, sortable, align }) => (
              <th
                key={field}
                className={`whitespace-nowrap ${align === "right" ? "text-right" : ""}`}
              >
                {sortable ? (
                  <button
                    className="font-medium hover:text-[var(--color-text-primary)]"
                    onClick={() =>
                      onSort(field as (typeof SORTABLE_DEAL_FIELDS)[number])
                    }
                    type="button"
                  >
                    {label}
                    {sortField === field ? sortIndicator(field) : ""}
                  </button>
                ) : (
                  <span className="font-medium">{label}</span>
                )}
              </th>
            ))}
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            <tr>
              <td colSpan={16} className="py-8 text-center text-[var(--color-text-secondary)]">
                Loading deals...
              </td>
            </tr>
          ) : deals.length === 0 ? (
            <tr>
              <td colSpan={15} className="py-10 text-center">
                <p className="text-base font-medium text-[var(--color-text-primary)]">
                  No deals found
                </p>
                <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                  Create your first deal or adjust your filters.
                </p>
                <Button className="mt-4" onClick={onOpenCreate}>
                  + New Deal
                </Button>
              </td>
            </tr>
          ) : (
            deals.map((deal) => (
              <tr key={deal.id}>
                <td>
                  <input
                    aria-label={`Select ${deal.companyName}`}
                    checked={selectedIds.includes(deal.id)}
                    onChange={() => onToggleSelect(deal.id)}
                    type="checkbox"
                  />
                </td>
                <td className="font-medium text-[var(--color-text-primary)]">
                  <button
                    className="text-left hover:text-[var(--color-accent)]"
                    onClick={() => onOpenDetail(deal)}
                    type="button"
                  >
                    {deal.companyName}
                  </button>
                </td>
                <td className="text-[var(--color-text-secondary)]">{deal.pic}</td>
                <td className="text-[var(--color-text-secondary)]">
                  {deal.contactTel ?? "—"}
                </td>
                <td className="text-[var(--color-text-secondary)]">
                  {deal.contactEmail ?? "—"}
                </td>
                <td className="text-[var(--color-text-secondary)]">
                  {deal.location ?? "—"}
                </td>
                <td className="max-w-xs truncate text-[var(--color-text-secondary)]">
                  {deal.inquiry ?? "—"}
                </td>
                <td>
                  <LineItemsCell deal={deal} />
                </td>
                <td className="text-right tabular-nums">
                  {NUMBER_FORMAT.format(deal.qty)}
                </td>
                <td className="text-right tabular-nums">
                  {formatCurrency(deal.amount, deal.currency)}
                </td>
                <td className="text-right font-medium tabular-nums">
                  {formatCurrency(deal.totalAmount, deal.currency)}
                </td>
                <td>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusPill kind="progress" value={deal.progress} />
                  </div>
                </td>
                <td className="text-[var(--color-text-secondary)]">
                  {deal.poNumber ?? "—"}
                </td>
                <td>
                  <span
                    className={
                      deal.deliveryStatus === "Overdue"
                        ? "text-[var(--color-danger)]"
                        : deal.deliveryStatus === "In Delivery"
                          ? "text-[var(--color-warning)]"
                          : "text-[var(--color-text-secondary)]"
                    }
                  >
                    {deal.deliveryStatus}
                  </span>
                </td>
                <td>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      aria-label={`Mark ${deal.companyName} as finished`}
                      checked={isDealFinished(deal.progress)}
                      disabled={
                        finishingId === deal.id ||
                        (!dealListItemCanFinish(deal) &&
                          !isDealFinished(deal.progress))
                      }
                      onChange={(event) =>
                        onMarkFinished(deal, event.target.checked)
                      }
                      className="h-4 w-4 rounded border-[var(--color-border)] text-[var(--color-accent)] disabled:cursor-not-allowed disabled:opacity-40"
                    />
                    <span className="sr-only">Mark as Finished</span>
                  </label>
                </td>
                <td>
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" onClick={() => onOpenDetail(deal)}>
                      View
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => onEdit(deal)}>
                      Edit
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => onDelete(deal)}>
                      Delete
                    </Button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
