"use client";

import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/shared/button";
import { Input } from "@/components/shared/input";
import { formatCurrency } from "@/lib/format";
import type { DealDetail, LineItemDto, LineItemInput } from "@/lib/deals/types";

type LineItemsEditorProps = {
  dealId: string;
  currency: string;
  onChanged?: () => void;
};

const emptyDraft: LineItemInput = {
  brand: "",
  itemName: "",
  qty: 1,
  unitPrice: 0,
  taxPercent: 0,
};

export function LineItemsEditor({
  dealId,
  currency,
  onChanged,
}: LineItemsEditorProps) {
  const [items, setItems] = useState<LineItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [draft, setDraft] = useState<LineItemInput>(emptyDraft);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/deals/${dealId}`);
      if (!response.ok) return;
      const json = await response.json();
      const detail = json.data as DealDetail;
      setItems(detail.lineItems ?? []);
    } finally {
      setLoading(false);
    }
  }, [dealId]);

  useEffect(() => {
    void load();
  }, [load]);

  const saveField = async (
    item: LineItemDto,
    field: "brand" | "itemName" | "qty" | "unitPrice" | "taxPercent",
    value: string | number,
  ) => {
    setError(null);
    const response = await fetch(`/api/deals/${dealId}/line-items/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: value }),
    });
    const json = await response.json();
    if (!response.ok) {
      setError(json.error ?? Object.values(json.errors ?? {}).join(", ") ?? "Update failed");
      return;
    }
    setItems((json.deal as DealDetail).lineItems ?? []);
    onChanged?.();
  };

  const addItem = async () => {
    if (!draft.brand.trim() || !draft.itemName.trim()) {
      setError("Brand and item name are required.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const response = await fetch(`/api/deals/${dealId}/line-items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const json = await response.json();
      if (!response.ok) {
        setError(json.error ?? "Failed to add line item");
        return;
      }
      setItems((json.deal as DealDetail).lineItems ?? []);
      setDraft(emptyDraft);
      setShowAdd(false);
      onChanged?.();
    } finally {
      setSaving(false);
    }
  };

  const deleteItem = async (id: string) => {
    if (!window.confirm("Delete this line item?")) return;
    const response = await fetch(`/api/deals/${dealId}/line-items/${id}`, {
      method: "DELETE",
    });
    const json = await response.json();
    if (response.ok) {
      setItems((json.deal as DealDetail).lineItems ?? []);
      onChanged?.();
    }
  };

  const total = items.reduce((sum, item) => sum + item.totalAmount, 0);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-[12px] font-medium tracking-wide text-[var(--color-text-secondary)]">
          Pricing / Line Items
        </label>
        <Button
          size="sm"
          type="button"
          variant="secondary"
          onClick={() => setShowAdd((value) => !value)}
        >
          + Add Item
        </Button>
      </div>

      {error ? (
        <p className="text-[12px] text-[var(--color-danger)]">{error}</p>
      ) : null}

      {loading ? (
        <p className="text-[13px] text-[var(--color-text-secondary)]">Loading items...</p>
      ) : items.length === 0 && !showAdd ? (
        <p className="rounded-[var(--radius-md)] border border-dashed border-[var(--color-border)] px-3 py-4 text-center text-[13px] text-[var(--color-text-secondary)]">
          No line items yet. Add one to set pricing.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--color-border-subtle)]">
          <table className="data-table">
            <thead>
              <tr>
                <th>Brand</th>
                <th>Item</th>
                <th className="text-right">Qty</th>
                <th className="text-right">Unit Price</th>
                <th className="text-right">Tax %</th>
                <th className="text-right">Total</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="min-w-[90px]">
                    <input
                      className="w-full rounded-[var(--radius-sm)] border border-transparent bg-transparent px-1.5 py-1 text-[13px] hover:border-[var(--color-border)] focus:border-[var(--color-accent)] focus:bg-white focus:outline-none"
                      defaultValue={item.brand}
                      onBlur={(e) =>
                        e.target.value.trim() !== item.brand &&
                        void saveField(item, "brand", e.target.value.trim())
                      }
                    />
                  </td>
                  <td className="min-w-[120px]">
                    <input
                      className="w-full rounded-[var(--radius-sm)] border border-transparent bg-transparent px-1.5 py-1 text-[13px] hover:border-[var(--color-border)] focus:border-[var(--color-accent)] focus:bg-white focus:outline-none"
                      defaultValue={item.itemName}
                      onBlur={(e) =>
                        e.target.value.trim() !== item.itemName &&
                        void saveField(item, "itemName", e.target.value.trim())
                      }
                    />
                  </td>
                  <td className="min-w-[64px]">
                    <input
                      className="w-full rounded-[var(--radius-sm)] border border-transparent bg-transparent px-1.5 py-1 text-right text-[13px] tabular-nums hover:border-[var(--color-border)] focus:border-[var(--color-accent)] focus:bg-white focus:outline-none"
                      defaultValue={item.qty}
                      inputMode="decimal"
                      onBlur={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isFinite(v) && v !== item.qty)
                          void saveField(item, "qty", v);
                      }}
                    />
                  </td>
                  <td className="min-w-[84px]">
                    <input
                      className="w-full rounded-[var(--radius-sm)] border border-transparent bg-transparent px-1.5 py-1 text-right text-[13px] tabular-nums hover:border-[var(--color-border)] focus:border-[var(--color-accent)] focus:bg-white focus:outline-none"
                      defaultValue={item.unitPrice}
                      inputMode="decimal"
                      onBlur={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isFinite(v) && v !== item.unitPrice)
                          void saveField(item, "unitPrice", v);
                      }}
                    />
                  </td>
                  <td className="min-w-[60px]">
                    <input
                      className="w-full rounded-[var(--radius-sm)] border border-transparent bg-transparent px-1.5 py-1 text-right text-[13px] tabular-nums hover:border-[var(--color-border)] focus:border-[var(--color-accent)] focus:bg-white focus:outline-none"
                      defaultValue={item.taxPercent}
                      inputMode="decimal"
                      onBlur={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isFinite(v) && v !== item.taxPercent)
                          void saveField(item, "taxPercent", v);
                      }}
                    />
                  </td>
                  <td className="text-right font-medium tabular-nums">
                    {formatCurrency(item.totalAmount, currency)}
                  </td>
                  <td className="text-right">
                    <button
                      className="text-[12px] text-[var(--color-text-tertiary)] hover:text-[var(--color-danger)]"
                      onClick={() => void deleteItem(item.id)}
                      type="button"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showAdd ? (
        <div className="space-y-3 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-muted)] p-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Brand"
              value={draft.brand}
              onChange={(e) => setDraft({ ...draft, brand: e.target.value })}
            />
            <Input
              label="Item Name"
              value={draft.itemName}
              onChange={(e) => setDraft({ ...draft, itemName: e.target.value })}
            />
            <Input
              label="Qty"
              type="number"
              min="0"
              value={draft.qty}
              onChange={(e) => setDraft({ ...draft, qty: Number(e.target.value) })}
            />
            <Input
              label="Unit Price"
              type="number"
              min="0"
              step="0.01"
              value={draft.unitPrice}
              onChange={(e) =>
                setDraft({ ...draft, unitPrice: Number(e.target.value) })
              }
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button size="sm" type="button" variant="ghost" onClick={() => setShowAdd(false)}>
              Cancel
            </Button>
            <Button size="sm" type="button" disabled={saving} onClick={addItem}>
              Save Item
            </Button>
          </div>
        </div>
      ) : null}

      {items.length > 0 ? (
        <div className="flex justify-between border-t border-[var(--color-border-subtle)] pt-2 text-[13px]">
          <span className="text-[var(--color-text-secondary)]">Deal Total</span>
          <span className="font-semibold tabular-nums">
            {formatCurrency(total, currency)}
          </span>
        </div>
      ) : null}
      <p className="text-[11px] text-[var(--color-text-tertiary)]">
        Edit any cell and click away to save. Deal total recalculates automatically.
      </p>
    </div>
  );
}
