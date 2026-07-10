"use client";

import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/shared/button";
import { Input } from "@/components/shared/input";
import { SupplierPicker } from "@/components/deals/supplier-picker";
import type { DealDetail, LineItemDto, SupplierItemInput } from "@/lib/deals/types";

type SuppliersEditorProps = {
  dealId: string;
  lineItems: LineItemDto[];
  currency: string;
  onChanged?: () => void;
};

const emptyDraft: SupplierItemInput = {
  supplierName: "",
  category: "",
};

export function SuppliersEditor({
  dealId,
  onChanged,
}: SuppliersEditorProps) {
  const [items, setItems] = useState<DealDetail["supplierItems"]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [draft, setDraft] = useState<SupplierItemInput>(emptyDraft);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/deals/${dealId}`);
      if (!response.ok) return;
      const json = await response.json();
      setItems((json.data as DealDetail).supplierItems ?? []);
    } finally {
      setLoading(false);
    }
  }, [dealId]);

  useEffect(() => {
    void load();
  }, [load]);

  const addItem = async () => {
    if (!draft.supplierName.trim() || !draft.category.trim()) {
      setError("Supplier and category are required.");
      return;
    }
    setError(null);
    const response = await fetch(`/api/deals/${dealId}/suppliers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });
    const json = await response.json();
    if (!response.ok) {
      setError(json.error ?? "Failed to add supplier");
      return;
    }
    setItems((json.deal as DealDetail).supplierItems ?? []);
    setDraft(emptyDraft);
    setShowAdd(false);
    onChanged?.();
  };

  const deleteItem = async (id: string) => {
    if (!window.confirm("Remove this supplier from the deal?")) return;
    const response = await fetch(`/api/deals/${dealId}/suppliers/${id}`, {
      method: "DELETE",
    });
    const json = await response.json();
    if (response.ok) {
      setItems((json.deal as DealDetail).supplierItems ?? []);
      onChanged?.();
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-[12px] font-medium tracking-wide text-[var(--color-text-secondary)]">
          Suppliers
        </label>
        <Button size="sm" type="button" variant="secondary" onClick={() => setShowAdd((v) => !v)}>
          + Add Supplier
        </Button>
      </div>

      {error ? <p className="text-[12px] text-[var(--color-danger)]">{error}</p> : null}

      {loading ? (
        <p className="text-[13px] text-[var(--color-text-secondary)]">Loading suppliers...</p>
      ) : items.length === 0 && !showAdd ? (
        <p className="rounded-[var(--radius-md)] border border-dashed border-[var(--color-border)] px-3 py-4 text-center text-[13px] text-[var(--color-text-secondary)]">
          No suppliers allocated. Add one to map categories to suppliers.
        </p>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] px-3 py-2 text-[13px]"
            >
              <div>
                <p className="font-medium">{item.supplierName}</p>
                <p className="text-[var(--color-text-secondary)]">{item.category}</p>
              </div>
              <button
                className="text-[12px] text-[var(--color-text-tertiary)] hover:text-[var(--color-danger)]"
                onClick={() => void deleteItem(item.id)}
                type="button"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      {showAdd ? (
        <div className="space-y-3 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-muted)] p-3">
          <SupplierPicker
            value={draft.supplierName}
            supplierMasterId={draft.supplierMasterId}
            onChange={({ supplierName, supplierMasterId }) =>
              setDraft({ ...draft, supplierName, supplierMasterId })
            }
          />
          <Input
            label="Category"
            value={draft.category}
            onChange={(e) => setDraft({ ...draft, category: e.target.value })}
            placeholder="e.g. Footwear, Apparel"
          />
          <div className="flex justify-end gap-2">
            <Button size="sm" type="button" variant="ghost" onClick={() => setShowAdd(false)}>
              Cancel
            </Button>
            <Button size="sm" type="button" onClick={addItem}>
              Save Supplier
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
