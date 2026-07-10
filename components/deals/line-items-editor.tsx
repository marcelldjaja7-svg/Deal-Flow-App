"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/shared/button";
import { Input } from "@/components/shared/input";
import { formatCurrency } from "@/lib/format";
import type { DealDetail, LineItemDto, LineItemInput } from "@/lib/deals/types";

type ProductOption = {
  id: string;
  sku: string | null;
  name: string;
  brand: string;
  category: string | null;
  listPrice: number | null;
  currency: string;
};

type LineItemsEditorProps = {
  dealId: string;
  currency: string;
  onChanged?: () => void;
};

const emptyDraft = (currency: string): LineItemInput => ({
  sku: "",
  category: "",
  brand: "",
  itemName: "",
  qty: 1,
  unitPrice: 0,
  taxPercent: 0,
  currency,
});

type EditableField =
  | "sku"
  | "category"
  | "brand"
  | "itemName"
  | "qty"
  | "unitPrice"
  | "taxPercent"
  | "currency";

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
  const [draft, setDraft] = useState<LineItemInput>(() => emptyDraft(currency));
  const [productQuery, setProductQuery] = useState("");
  const [productOptions, setProductOptions] = useState<ProductOption[]>([]);
  const productTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  useEffect(() => {
    if (productTimer.current) clearTimeout(productTimer.current);
    if (!productQuery.trim()) {
      setProductOptions([]);
      return;
    }
    productTimer.current = setTimeout(async () => {
      const response = await fetch(
        `/api/products?search=${encodeURIComponent(productQuery.trim())}`,
      );
      if (!response.ok) return;
      const json = await response.json();
      setProductOptions((json.data ?? []).slice(0, 8));
    }, 300);
    return () => {
      if (productTimer.current) clearTimeout(productTimer.current);
    };
  }, [productQuery]);

  const applyProduct = (product: ProductOption, target: "draft" | LineItemDto) => {
    const patch = {
      productId: product.id,
      sku: product.sku ?? "",
      category: product.category ?? "",
      brand: product.brand,
      itemName: product.name,
      unitPrice: product.listPrice ?? 0,
      currency: product.currency,
    };
    if (target === "draft") {
      setDraft((d) => ({ ...d, ...patch }));
      setProductQuery("");
    } else {
      void saveFields(target, patch);
    }
  };

  const saveFields = async (item: LineItemDto, patch: Partial<LineItemInput>) => {
    setError(null);
    const response = await fetch(`/api/deals/${dealId}/line-items/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const json = await response.json();
    if (!response.ok) {
      setError(json.error ?? Object.values(json.errors ?? {}).join(", ") ?? "Update failed");
      return;
    }
    setItems((json.deal as DealDetail).lineItems ?? []);
    onChanged?.();
  };

  const saveField = async (
    item: LineItemDto,
    field: EditableField,
    value: string | number,
  ) => {
    await saveFields(item, { [field]: value });
  };

  const addItem = async () => {
    if (!draft.brand?.trim() || !draft.itemName?.trim()) {
      setError("Brand and product name are required.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const response = await fetch(`/api/deals/${dealId}/line-items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...draft, currency: draft.currency ?? currency }),
      });
      const json = await response.json();
      if (!response.ok) {
        setError(json.error ?? "Failed to add line item");
        return;
      }
      setItems((json.deal as DealDetail).lineItems ?? []);
      setDraft(emptyDraft(currency));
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
          No line items yet. Add one to set pricing and sync to Products.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--color-border-subtle)]">
          <table className="data-table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Product</th>
                <th>Brand</th>
                <th>Category</th>
                <th className="text-right">Qty</th>
                <th className="text-right">Price</th>
                <th>Currency</th>
                <th className="text-right">Total</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="min-w-[72px]">
                    <input
                      className="w-full rounded-[var(--radius-sm)] border border-transparent bg-transparent px-1.5 py-1 text-[13px] hover:border-[var(--color-border)] focus:border-[var(--color-accent)] focus:bg-white focus:outline-none"
                      defaultValue={item.sku ?? ""}
                      onBlur={(e) => {
                        const v = e.target.value.trim();
                        if (v !== (item.sku ?? "")) void saveField(item, "sku", v);
                      }}
                    />
                  </td>
                  <td className="min-w-[100px]">
                    <input
                      className="w-full rounded-[var(--radius-sm)] border border-transparent bg-transparent px-1.5 py-1 text-[13px] hover:border-[var(--color-border)] focus:border-[var(--color-accent)] focus:bg-white focus:outline-none"
                      defaultValue={item.itemName}
                      onBlur={(e) => {
                        const v = e.target.value.trim();
                        if (v !== item.itemName) void saveField(item, "itemName", v);
                      }}
                    />
                  </td>
                  <td className="min-w-[80px]">
                    <input
                      className="w-full rounded-[var(--radius-sm)] border border-transparent bg-transparent px-1.5 py-1 text-[13px] hover:border-[var(--color-border)] focus:border-[var(--color-accent)] focus:bg-white focus:outline-none"
                      defaultValue={item.brand}
                      onBlur={(e) => {
                        const v = e.target.value.trim();
                        if (v !== item.brand) void saveField(item, "brand", v);
                      }}
                    />
                  </td>
                  <td className="min-w-[80px]">
                    <input
                      className="w-full rounded-[var(--radius-sm)] border border-transparent bg-transparent px-1.5 py-1 text-[13px] hover:border-[var(--color-border)] focus:border-[var(--color-accent)] focus:bg-white focus:outline-none"
                      defaultValue={item.category ?? ""}
                      onBlur={(e) => {
                        const v = e.target.value.trim();
                        if (v !== (item.category ?? "")) void saveField(item, "category", v);
                      }}
                    />
                  </td>
                  <td className="min-w-[56px]">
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
                  <td className="min-w-[72px]">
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
                  <td className="min-w-[56px]">
                    <input
                      className="w-full rounded-[var(--radius-sm)] border border-transparent bg-transparent px-1.5 py-1 text-[13px] hover:border-[var(--color-border)] focus:border-[var(--color-accent)] focus:bg-white focus:outline-none"
                      defaultValue={item.currency ?? currency}
                      onBlur={(e) => {
                        const v = e.target.value.trim();
                        if (v !== (item.currency ?? currency))
                          void saveField(item, "currency", v);
                      }}
                    />
                  </td>
                  <td className="text-right font-medium tabular-nums">
                    {formatCurrency(item.totalAmount, item.currency ?? currency)}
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
          <Input
            label="Search Products catalog"
            placeholder="SKU, name, brand..."
            value={productQuery}
            onChange={(e) => setProductQuery(e.target.value)}
          />
          {productOptions.length > 0 ? (
            <ul className="max-h-32 overflow-auto rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-white">
              {productOptions.map((product) => (
                <li key={product.id}>
                  <button
                    className="w-full px-3 py-2 text-left text-[13px] hover:bg-[var(--color-bg-muted)]"
                    type="button"
                    onClick={() => applyProduct(product, "draft")}
                  >
                    {product.sku ? `${product.sku} — ` : ""}
                    {product.brand} {product.name}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Input
              label="SKU"
              value={draft.sku ?? ""}
              onChange={(e) => setDraft({ ...draft, sku: e.target.value })}
            />
            <Input
              label="Product Name"
              value={draft.itemName}
              onChange={(e) => setDraft({ ...draft, itemName: e.target.value })}
            />
            <Input
              label="Brand"
              value={draft.brand}
              onChange={(e) => setDraft({ ...draft, brand: e.target.value })}
            />
            <Input
              label="Category"
              value={draft.category ?? ""}
              onChange={(e) => setDraft({ ...draft, category: e.target.value })}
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
            <Input
              label="Currency"
              value={draft.currency ?? currency}
              onChange={(e) => setDraft({ ...draft, currency: e.target.value })}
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
        Line items sync to the Products catalog. Edit any cell and click away to save.
      </p>
    </div>
  );
}
