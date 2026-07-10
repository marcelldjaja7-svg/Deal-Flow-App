"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/shared/button";
import { Input } from "@/components/shared/input";
import { Modal } from "@/components/shared/modal";
import { EXCEL_DEAL_COLUMN_LABELS } from "@/lib/deals/constants";

type SupplierRecord = {
  id: string;
  companyName: string;
  pic: string | null;
  contactTel: string | null;
  contactEmail: string | null;
  location: string | null;
  inquiry: string | null;
  brand: string | null;
  pipelineItemCount: number;
  linkedDeals: number;
  linkedDealIds: string[];
  categories: string[];
  poNumber: string | null;
};

type SupplierSummary = {
  supplierCount: number;
  totalPipelineItems: number;
  totalLinkedDeals: number;
};

const emptyForm = {
  companyName: "",
  pic: "",
  contactTel: "",
  contactEmail: "",
  location: "",
  inquiry: "",
  brand: "",
};

export function SupplierDirectoryPage() {
  const [items, setItems] = useState<SupplierRecord[]>([]);
  const [summary, setSummary] = useState<SupplierSummary | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SupplierRecord | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    const response = await fetch(`/api/supplier-directory?${params}`);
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

  const openEdit = (record: SupplierRecord) => {
    setEditing(record);
    setForm({
      companyName: record.companyName,
      pic: record.pic ?? "",
      contactTel: record.contactTel ?? "",
      contactEmail: record.contactEmail ?? "",
      location: record.location ?? "",
      inquiry: record.inquiry ?? "",
      brand: record.brand ?? "",
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    const response = await fetch(
      editing ? `/api/supplier-directory/${editing.id}` : "/api/supplier-directory",
      {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      },
    );
    const json = await response.json();
    setSaving(false);

    if (!response.ok) {
      setMessage(json.error ?? "Failed to save supplier");
      return;
    }

    setModalOpen(false);
    void fetchItems();
  };

  const handleDelete = async (record: SupplierRecord) => {
    if (!confirm(`Delete ${record.companyName}?`)) return;
    const response = await fetch(`/api/supplier-directory/${record.id}`, {
      method: "DELETE",
    });
    if (!response.ok) {
      setMessage("Failed to delete supplier");
      return;
    }
    void fetchItems();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-[var(--color-text-primary)] md:text-2xl">
            Supplier Information
          </h1>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Supplier contacts linked to deal pipeline allocations.
          </p>
        </div>
        <Button onClick={openCreate}>+ Add Supplier</Button>
      </div>

      {message ? (
        <div className="rounded-lg border border-[var(--color-border-subtle)] bg-white px-4 py-3 text-sm">
          {message}
        </div>
      ) : null}

      {summary ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-4 shadow-[var(--shadow-md)]">
            <p className="text-sm text-[var(--color-text-secondary)]">Suppliers</p>
            <p className="mt-1 text-2xl font-semibold">{summary.supplierCount}</p>
          </div>
          <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-4 shadow-[var(--shadow-md)]">
            <p className="text-sm text-[var(--color-text-secondary)]">Pipeline rows</p>
            <p className="mt-1 text-2xl font-semibold">{summary.totalPipelineItems}</p>
          </div>
          <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-4 shadow-[var(--shadow-md)]">
            <p className="text-sm text-[var(--color-text-secondary)]">Linked deals</p>
            <p className="mt-1 text-2xl font-semibold">{summary.totalLinkedDeals}</p>
          </div>
        </div>
      ) : null}

      <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-4 shadow-[var(--shadow-md)]">
        <Input
          label="Search"
          placeholder="Company, PIC, email, brand..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      <div className="overflow-x-auto surface">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-secondary)] text-[11px] uppercase tracking-wide text-[var(--color-text-secondary)]">
            <tr>
              <th className="px-4 py-3">{EXCEL_DEAL_COLUMN_LABELS.companyName}</th>
              <th className="px-4 py-3">{EXCEL_DEAL_COLUMN_LABELS.pic}</th>
              <th className="px-4 py-3">{EXCEL_DEAL_COLUMN_LABELS.contactEmail}</th>
              <th className="px-4 py-3">{EXCEL_DEAL_COLUMN_LABELS.location}</th>
              <th className="px-4 py-3">Categories</th>
              <th className="px-4 py-3">Pipeline</th>
              <th className="px-4 py-3">Deals</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-[var(--color-text-secondary)]">
                  Loading supplier records...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-[var(--color-text-secondary)]">
                  No supplier records yet.
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr
                  key={item.id}
                  className="border-b border-[var(--color-border-subtle)] hover:bg-[var(--color-bg-tertiary)]"
                >
                  <td className="px-4 py-3 font-medium">{item.companyName}</td>
                  <td className="px-4 py-3">{item.pic ?? "—"}</td>
                  <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                    {item.contactEmail ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                    {item.location ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                    {item.categories.length > 0 ? item.categories.join(", ") : "—"}
                  </td>
                  <td className="px-4 py-3">{item.pipelineItemCount}</td>
                  <td className="px-4 py-3">
                    {item.linkedDealIds.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {item.linkedDealIds.map((dealId) => (
                          <Link
                            key={dealId}
                            href={`/deals?deal=${dealId}`}
                            className="text-[12px] text-[var(--color-accent)] hover:underline"
                          >
                            View
                          </Link>
                        ))}
                      </div>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <Button size="sm" variant="ghost" onClick={() => openEdit(item)}>
                        Edit
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => handleDelete(item)}>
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
        title={editing ? "Edit Supplier" : "Add Supplier"}
        onClose={() => setModalOpen(false)}
      >
        <div className="space-y-4">
          <Input
            label={EXCEL_DEAL_COLUMN_LABELS.companyName}
            value={form.companyName}
            onChange={(event) => setForm({ ...form, companyName: event.target.value })}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label={EXCEL_DEAL_COLUMN_LABELS.pic}
              value={form.pic}
              onChange={(event) => setForm({ ...form, pic: event.target.value })}
            />
            <Input
              label={EXCEL_DEAL_COLUMN_LABELS.contactTel}
              value={form.contactTel}
              onChange={(event) => setForm({ ...form, contactTel: event.target.value })}
            />
            <Input
              label={EXCEL_DEAL_COLUMN_LABELS.contactEmail}
              type="email"
              value={form.contactEmail}
              onChange={(event) => setForm({ ...form, contactEmail: event.target.value })}
            />
            <Input
              label={EXCEL_DEAL_COLUMN_LABELS.location}
              value={form.location}
              onChange={(event) => setForm({ ...form, location: event.target.value })}
            />
            <Input
              label={EXCEL_DEAL_COLUMN_LABELS.brand}
              value={form.brand}
              onChange={(event) => setForm({ ...form, brand: event.target.value })}
            />
          </div>
          <Input
            label={EXCEL_DEAL_COLUMN_LABELS.inquiry}
            value={form.inquiry}
            onChange={(event) => setForm({ ...form, inquiry: event.target.value })}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button disabled={saving} onClick={handleSave}>
              Save Supplier
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
