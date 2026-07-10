"use client";

import { Button } from "@/components/shared/button";
import { StatusPill } from "@/components/shared/status-pill";
import {
  EXCEL_DEAL_COLUMN_LABELS,
  SORTABLE_DEAL_FIELDS,
} from "@/lib/deals/constants";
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
};

const NUMBER_FORMAT = new Intl.NumberFormat("en-US");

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
}: DealsTableProps) {
  const headers: { field: string; label: string; sortable?: boolean; align?: "right" }[] = [
    { field: "companyName", label: EXCEL_DEAL_COLUMN_LABELS.companyName, sortable: true },
    { field: "pic", label: EXCEL_DEAL_COLUMN_LABELS.pic, sortable: true },
    { field: "contactTel", label: EXCEL_DEAL_COLUMN_LABELS.contactTel },
    { field: "contactEmail", label: EXCEL_DEAL_COLUMN_LABELS.contactEmail },
    { field: "location", label: EXCEL_DEAL_COLUMN_LABELS.location },
    { field: "inquiry", label: EXCEL_DEAL_COLUMN_LABELS.inquiry },
    { field: "brand", label: EXCEL_DEAL_COLUMN_LABELS.brand, sortable: true },
    { field: "qty", label: EXCEL_DEAL_COLUMN_LABELS.qty, align: "right" },
    { field: "amount", label: EXCEL_DEAL_COLUMN_LABELS.amount, align: "right" },
    { field: "totalAmount", label: EXCEL_DEAL_COLUMN_LABELS.totalAmount, align: "right" },
    { field: "status", label: EXCEL_DEAL_COLUMN_LABELS.status, sortable: true },
    { field: "poNumber", label: EXCEL_DEAL_COLUMN_LABELS.poNumber },
    { field: "deliveryStatus", label: EXCEL_DEAL_COLUMN_LABELS.deliveryStatus },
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
              <td colSpan={15} className="py-8 text-center text-[var(--color-text-secondary)]">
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
                <td className="text-[var(--color-text-secondary)]">
                  {deal.brand || "—"}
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
                  <StatusPill kind="status" value={deal.status} />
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
