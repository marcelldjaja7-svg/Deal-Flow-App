"use client";

import type { DealProgress, DealStatus } from "@prisma/client";

import {
  EditableNumberCell,
  EditableSelectCell,
  EditableTextCell,
} from "@/components/deals/editable-cell";
import { Button } from "@/components/shared/button";
import {
  DEAL_PROGRESS_OPTIONS,
  DEAL_STATUS_OPTIONS,
  EXCEL_DEAL_COLUMN_LABELS,
  SORTABLE_DEAL_FIELDS,
} from "@/lib/deals/constants";
import type { DealInput, DealListItem } from "@/lib/deals/types";

type DealsEditableTableProps = {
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
  onRefresh: () => Promise<void>;
  onError: (message: string) => void;
};

async function patchDeal(id: string, body: Partial<DealInput>) {
  const response = await fetch(`/api/deals/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await response.json();
  if (!response.ok) {
    throw new Error(json.error ?? Object.values(json.errors ?? {}).join(", ") ?? "Update failed");
  }
  return json.data as DealListItem;
}

export function DealsEditableTable({
  deals,
  isLoading,
  selectedIds,
  sortField,
  onToggleSelect,
  onToggleSelectAll,
  onSort,
  sortIndicator,
  onOpenDetail,
  onOpenCreate,
  onDelete,
  onRefresh,
  onError,
}: DealsEditableTableProps) {
  const saveDealField = async (
    deal: DealListItem,
    field: keyof DealInput,
    value: string | number | null,
  ) => {
    try {
      const payload: Partial<DealInput> = { [field]: value };
      if (field === "status" && value === "lost") {
        payload.lostReason = deal.lostReason ?? "other";
      }
      await patchDeal(deal.id, payload);
      await onRefresh();
    } catch (error) {
      onError(error instanceof Error ? error.message : "Failed to update deal");
    }
  };

  const saveFinancialField = async (
    deal: DealListItem,
    field: "qty" | "amount" | "totalAmount",
    value: number,
  ) => {
    try {
      if (deal.lineItemCount > 1) {
        onError("Deals with multiple line items must be edited in deal detail.");
        return;
      }

      if (deal.primaryLineItemId) {
        const qty = field === "qty" ? value : deal.qty || 1;
        const amount = field === "amount" ? value : deal.amount;
        const total = field === "totalAmount" ? value : deal.totalAmount;
        const basis = field === "totalAmount" ? total : amount;
        const unitPrice = qty > 0 ? basis / qty : basis;

        const response = await fetch(
          `/api/deals/${deal.id}/line-items/${deal.primaryLineItemId}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              qty: field === "qty" ? value : undefined,
              unitPrice,
            }),
          },
        );
        const json = await response.json();
        if (!response.ok) {
          throw new Error(json.error ?? "Failed to update line item");
        }
      } else if (field === "qty" && value > 0) {
        const response = await fetch(`/api/deals/${deal.id}/line-items`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            brand: deal.brand || "General",
            itemName: deal.inquiry?.slice(0, 80) || "General item",
            qty: value,
            unitPrice: deal.totalAmount > 0 ? deal.totalAmount / value : 0,
          }),
        });
        const json = await response.json();
        if (!response.ok) {
          throw new Error(json.error ?? "Failed to create line item");
        }
      } else {
        const totalValue =
          field === "totalAmount" ? value : field === "amount" ? value : deal.totalAmount;
        await patchDeal(deal.id, { dealTotal: totalValue });
      }

      await onRefresh();
    } catch (error) {
      onError(error instanceof Error ? error.message : "Failed to update amount");
    }
  };

  const headers: { field: string; label: string; sortable?: boolean }[] = [
    { field: "companyName", label: EXCEL_DEAL_COLUMN_LABELS.companyName, sortable: true },
    { field: "pic", label: EXCEL_DEAL_COLUMN_LABELS.pic, sortable: true },
    { field: "contactTel", label: EXCEL_DEAL_COLUMN_LABELS.contactTel },
    { field: "contactEmail", label: EXCEL_DEAL_COLUMN_LABELS.contactEmail },
    { field: "location", label: EXCEL_DEAL_COLUMN_LABELS.location },
    { field: "inquiry", label: EXCEL_DEAL_COLUMN_LABELS.inquiry },
    { field: "brand", label: EXCEL_DEAL_COLUMN_LABELS.brand, sortable: true },
    { field: "qty", label: EXCEL_DEAL_COLUMN_LABELS.qty },
    { field: "amount", label: EXCEL_DEAL_COLUMN_LABELS.amount },
    { field: "totalAmount", label: EXCEL_DEAL_COLUMN_LABELS.totalAmount },
    { field: "progress", label: EXCEL_DEAL_COLUMN_LABELS.progress, sortable: true },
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
            {headers.map(({ field, label, sortable }) => (
              <th key={field} className="whitespace-nowrap">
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
              <td colSpan={16} className="py-10 text-center">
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
            deals.map((deal) => {
              const financialReadOnly = deal.lineItemCount > 1;
              return (
                <tr key={deal.id}>
                  <td>
                    <input
                      aria-label={`Select ${deal.companyName}`}
                      checked={selectedIds.includes(deal.id)}
                      onChange={() => onToggleSelect(deal.id)}
                      type="checkbox"
                    />
                  </td>
                  <td className="min-w-[140px] font-medium">
                    <EditableTextCell
                      value={deal.companyName}
                      onSave={(value) => saveDealField(deal, "companyName", value)}
                    />
                  </td>
                  <td className="min-w-[100px]">
                    <EditableTextCell
                      value={deal.pic}
                      onSave={(value) => saveDealField(deal, "pic", value)}
                    />
                  </td>
                  <td className="min-w-[110px]">
                    <EditableTextCell
                      value={deal.contactTel}
                      onSave={(value) =>
                        saveDealField(deal, "contactTel", value || null)
                      }
                    />
                  </td>
                  <td className="min-w-[140px]">
                    <EditableTextCell
                      value={deal.contactEmail}
                      onSave={(value) =>
                        saveDealField(deal, "contactEmail", value || null)
                      }
                    />
                  </td>
                  <td className="min-w-[120px]">
                    <EditableTextCell
                      value={deal.location}
                      onSave={(value) => saveDealField(deal, "location", value || null)}
                    />
                  </td>
                  <td className="min-w-[180px]">
                    <EditableTextCell
                      multiline
                      value={deal.inquiry}
                      onSave={(value) => saveDealField(deal, "inquiry", value || null)}
                    />
                  </td>
                  <td className="min-w-[100px]">
                    <EditableTextCell
                      value={deal.brand}
                      onSave={(value) => saveDealField(deal, "brand", value || null)}
                    />
                  </td>
                  <td className="min-w-[72px]">
                    <EditableNumberCell
                      readOnly={financialReadOnly}
                      readOnlyTitle="Edit line items in deal detail"
                      value={deal.qty}
                      onSave={(value) => saveFinancialField(deal, "qty", value)}
                    />
                  </td>
                  <td className="min-w-[96px]">
                    <EditableNumberCell
                      readOnly={financialReadOnly}
                      readOnlyTitle="Edit line items in deal detail"
                      value={deal.amount}
                      onSave={(value) => saveFinancialField(deal, "amount", value)}
                    />
                  </td>
                  <td className="min-w-[104px]">
                    <EditableNumberCell
                      readOnly={financialReadOnly}
                      readOnlyTitle="Edit line items in deal detail"
                      value={deal.totalAmount}
                      onSave={(value) => saveFinancialField(deal, "totalAmount", value)}
                    />
                  </td>
                  <td className="min-w-[130px]">
                    <EditableSelectCell<DealProgress>
                      value={deal.progress}
                      options={DEAL_PROGRESS_OPTIONS}
                      onSave={(value) => saveDealField(deal, "progress", value)}
                    />
                  </td>
                  <td className="min-w-[110px]">
                    <EditableSelectCell<DealStatus>
                      value={deal.status}
                      options={DEAL_STATUS_OPTIONS}
                      onSave={(value) => saveDealField(deal, "status", value)}
                    />
                  </td>
                  <td className="min-w-[100px]">
                    <EditableTextCell
                      value={deal.poNumber}
                      onSave={(value) => saveDealField(deal, "poNumber", value || null)}
                    />
                  </td>
                  <td className="min-w-[110px]">
                    <span
                      className={
                        deal.deliveryStatus === "Overdue"
                          ? "text-[var(--color-danger)]"
                          : deal.deliveryStatus === "In Delivery"
                            ? "text-[var(--color-warning)]"
                            : "text-[var(--color-text-secondary)]"
                      }
                      title="Derived from progress and delivery dates"
                    >
                      {deal.deliveryStatus}
                    </span>
                  </td>
                  <td>
                    <div className="flex gap-1">
                      <Button size="sm" variant="ghost" onClick={() => onOpenDetail(deal)}>
                        View
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => onDelete(deal)}>
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
