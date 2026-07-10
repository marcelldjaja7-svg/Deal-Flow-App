"use client";

import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/shared/button";
import { Input } from "@/components/shared/input";
import { Modal } from "@/components/shared/modal";
import { formatCurrency } from "@/lib/format";

type ProductRecord = {
  id: string;
  sku: string | null;
  name: string;
  brand: string;
  category: string | null;
  description: string | null;
  unitOfMeasure: string;
  listPrice: number | null;
  costPrice: number | null;
  currency: string;
  isActive: boolean;
  notes: string | null;
  timesSold: number;
  totalQtySold: number;
  totalRevenue: number;
  activeDeals: number;
  wonDeals: number;
};

type ProductSummary = {
  productCount: number;
  activeProducts: number;
  totalRevenue: number;
  totalQtySold: number;
  topSeller: ProductRecord | null;
};

const emptyForm = {
  sku: "",
  name: "",
  brand: "",
  category: "",
  description: "",
  unitOfMeasure: "pcs",
  listPrice: "",
  costPrice: "",
  currency: "USD",
  isActive: true,
  notes: "",
};

export function ProductsPage() {
  const [items, setItems] = useState<ProductRecord[]>([]);
  const [summary, setSummary] = useState<ProductSummary | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProductRecord | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    const response = await fetch(`/api/products?${params}`);
    const json = await response.json();
    setItems(json.data ?? []);
    setSummary(json.summary ?? null);
    setLoading(false);
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchItems();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchItems]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (record: ProductRecord) => {
    setEditing(record);
    setForm({
      sku: record.sku ?? "",
      name: record.name,
      brand: record.brand,
      category: record.category ?? "",
      description: record.description ?? "",
      unitOfMeasure: record.unitOfMeasure,
      listPrice: record.listPrice?.toString() ?? "",
      costPrice: record.costPrice?.toString() ?? "",
      currency: record.currency,
      isActive: record.isActive,
      notes: record.notes ?? "",
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    const payload = {
      sku: form.sku || null,
      name: form.name,
      brand: form.brand,
      category: form.category || null,
      description: form.description || null,
      unitOfMeasure: form.unitOfMeasure,
      listPrice: form.listPrice ? Number(form.listPrice) : null,
      costPrice: form.costPrice ? Number(form.costPrice) : null,
      currency: form.currency,
      isActive: form.isActive,
      notes: form.notes || null,
    };

    const response = await fetch(
      editing ? `/api/products/${editing.id}` : "/api/products",
      {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
    );
    const json = await response.json();
    setSaving(false);

    if (!response.ok) {
      setMessage(json.error ?? "Failed to save product");
      return;
    }

    setModalOpen(false);
    void fetchItems();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this product?")) return;
    const response = await fetch(`/api/products/${id}`, { method: "DELETE" });
    if (!response.ok) {
      setMessage("Failed to delete product");
      return;
    }
    void fetchItems();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-[var(--color-text-primary)] md:text-2xl">
            Products
          </h1>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Product catalog with sales performance across deals.
          </p>
        </div>
        <Button onClick={openCreate}>+ Add Product</Button>
      </div>

      {message ? (
        <div className="rounded-lg border border-[var(--color-border-subtle)] bg-white px-4 py-3 text-sm">
          {message}
        </div>
      ) : null}

      {summary ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-4">
            <p className="text-xs text-[var(--color-text-tertiary)]">Products</p>
            <p className="mt-1 text-2xl font-semibold">{summary.productCount}</p>
            <p className="text-xs text-[var(--color-text-secondary)]">
              {summary.activeProducts} active
            </p>
          </div>
          <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-4">
            <p className="text-xs text-[var(--color-text-tertiary)]">Total Qty Sold</p>
            <p className="mt-1 text-2xl font-semibold">{summary.totalQtySold}</p>
          </div>
          <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-4">
            <p className="text-xs text-[var(--color-text-tertiary)]">Total Revenue</p>
            <p className="mt-1 text-2xl font-semibold">
              {formatCurrency(summary.totalRevenue)}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-4">
            <p className="text-xs text-[var(--color-text-tertiary)]">Top Seller</p>
            <p className="mt-1 truncate text-sm font-semibold">
              {summary.topSeller?.name ?? "—"}
            </p>
            <p className="text-xs text-[var(--color-text-secondary)]">
              {summary.topSeller
                ? `${summary.topSeller.totalQtySold} units`
                : "No sales yet"}
            </p>
          </div>
        </div>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          placeholder="Search products, SKU, brand..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      <div className="overflow-x-auto rounded-xl border border-[var(--color-border-subtle)] bg-white shadow-[var(--shadow-md)]">
        <table className="min-w-[960px] w-full text-left text-sm">
          <thead className="border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-secondary)] text-xs uppercase tracking-wide text-[var(--color-text-tertiary)]">
            <tr>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Product Name</th>
              <th className="px-4 py-3">Brand</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">List Price</th>
              <th className="px-4 py-3">Qty Sold</th>
              <th className="px-4 py-3">Revenue</th>
              <th className="px-4 py-3">Deals</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={10} className="px-4 py-8 text-center text-[var(--color-text-secondary)]">
                  Loading products...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={10} className="px-4 py-8 text-center text-[var(--color-text-secondary)]">
                  No products found. Add your catalog or import from Excel.
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr
                  key={item.id}
                  className="border-b border-[var(--color-border-subtle)] last:border-0 hover:bg-[var(--color-bg-secondary)]/50"
                >
                  <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                    {item.sku ?? "—"}
                  </td>
                  <td className="px-4 py-3 font-medium">{item.name}</td>
                  <td className="px-4 py-3">{item.brand}</td>
                  <td className="px-4 py-3">{item.category ?? "—"}</td>
                  <td className="px-4 py-3">
                    {item.listPrice != null
                      ? formatCurrency(item.listPrice, item.currency)
                      : "—"}
                  </td>
                  <td className="px-4 py-3">{item.totalQtySold}</td>
                  <td className="px-4 py-3">
                    {formatCurrency(item.totalRevenue, item.currency)}
                  </td>
                  <td className="px-4 py-3">
                    {item.activeDeals} active · {item.wonDeals} won
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                        item.isActive
                          ? "bg-green-50 text-green-700"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {item.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <Button variant="ghost" onClick={() => openEdit(item)}>
                        Edit
                      </Button>
                      <Button variant="ghost" onClick={() => handleDelete(item.id)}>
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Product" : "Add Product"}
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="SKU"
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
            />
            <Input
              label="Product Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <Input
              label="Brand"
              value={form.brand}
              onChange={(e) => setForm({ ...form, brand: e.target.value })}
            />
            <Input
              label="Category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            />
            <Input
              label="Unit of Measure"
              value={form.unitOfMeasure}
              onChange={(e) => setForm({ ...form, unitOfMeasure: e.target.value })}
            />
            <Input
              label="List Price"
              type="number"
              value={form.listPrice}
              onChange={(e) => setForm({ ...form, listPrice: e.target.value })}
            />
            <Input
              label="Cost Price"
              type="number"
              value={form.costPrice}
              onChange={(e) => setForm({ ...form, costPrice: e.target.value })}
            />
            <Input
              label="Currency"
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
            />
          </div>
          <Input
            label="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <Input
            label="Notes"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
            />
            Active product
          </label>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button disabled={saving} onClick={handleSave}>
              {saving ? "Saving..." : "Save Product"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
