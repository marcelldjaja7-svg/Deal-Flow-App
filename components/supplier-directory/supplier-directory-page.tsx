"use client";

import type { SupplierStatus } from "@prisma/client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/shared/button";
import { Input } from "@/components/shared/input";
import { Modal } from "@/components/shared/modal";
import { Select } from "@/components/shared/select";
import { SupplierStatusPill } from "@/components/shared/supplier-status-pill";
import { EXCEL_DEAL_COLUMN_LABELS, SUPPLIER_STATUS_OPTIONS } from "@/lib/deals/constants";
import { formatCurrency } from "@/lib/format";

type SupplierRecord = {
  id: string;
  companyName: string;
  pic: string | null;
  contactTel: string | null;
  contactEmail: string | null;
  location: string | null;
  inquiry: string | null;
  brand: string | null;
  progress: SupplierStatus;
  ordersGiven: number;
  ordersGivenValue: number;
  totalQty: number;
  activePos: number;
  deliveredCount: number;
  waitingQuotes: number;
  linkedDeals: number;
  linkedDealIds: string[];
  poNumber: string | null;
};

type SupplierSummary = {
  supplierCount: number;
  totalOrdersGiven: number;
  totalOrdersGivenValue: number;
  totalActivePos: number;
  totalWaitingQuotes: number;
};

const emptyForm = {
  companyName: "",
  pic: "",
  contactTel: "",
  contactEmail: "",
  location: "",
  inquiry: "",
  brand: "",
  progress: "waiting_quote" as SupplierStatus,
};

export function SupplierDirectoryPage() {
  const [items, setItems] = useState<SupplierRecord[]>([]);
  const [summary, setSummary] = useState<SupplierSummary | null>(null);
  const [search, setSearch] = useState("");
  const [progress, setProgress] = useState("");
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
    if (progress) params.set("progress", progress);
    const response = await fetch(`/api/supplier-directory?${params}`);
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
      progress: record.progress,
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
    setMessage(editing ? "Supplier updated." : "Supplier created.");
    await fetchItems();
  };

  const handleDelete = async (record: SupplierRecord) => {
    if (!window.confirm(`Delete ${record.companyName}?`)) return;
    const response = await fetch(`/api/supplier-directory/${record.id}`, {
      method: "DELETE",
    });
    if (response.ok) {
      setMessage("Supplier deleted.");
      await fetchItems();
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-text-tertiary)]">
            Master Data
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-[var(--color-text-primary)]">
            Supplier Information
          </h1>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Supplier contacts with compiled orders given out from the pipeline.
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
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-4 shadow-[var(--shadow-md)]">
            <p className="text-sm text-[var(--color-text-secondary)]">Suppliers</p>
            <p className="mt-1 text-2xl font-semibold">{summary.supplierCount}</p>
          </div>
          <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-4 shadow-[var(--shadow-md)]">
            <p className="text-sm text-[var(--color-text-secondary)]">Orders Given</p>
            <p className="mt-1 text-2xl font-semibold">{summary.totalOrdersGiven}</p>
          </div>
          <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-4 shadow-[var(--shadow-md)]">
            <p className="text-sm text-[var(--color-text-secondary)]">Given Value</p>
            <p className="mt-1 text-2xl font-semibold">
              {formatCurrency(summary.totalOrdersGivenValue)}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-4 shadow-[var(--shadow-md)]">
            <p className="text-sm text-[var(--color-text-secondary)]">Active POs</p>
            <p className="mt-1 text-2xl font-semibold">{summary.totalActivePos}</p>
          </div>
        </div>
      ) : null}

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
              { value: "", label: "All statuses" },
              ...SUPPLIER_STATUS_OPTIONS.map((option) => ({
                value: option.value,
                label: option.label,
              })),
            ]}
          />
        </div>
      </div>

      <div className="overflow-hidden surface">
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
                <th className="px-4 py-3 text-right">{EXCEL_DEAL_COLUMN_LABELS.qty}</th>
                <th className="px-4 py-3 text-right">Orders Given</th>
                <th className="px-4 py-3 text-right">Given Value</th>
                <th className="px-4 py-3 text-right">Active POs</th>
                <th className="px-4 py-3">Deals</th>
                <th className="px-4 py-3">{EXCEL_DEAL_COLUMN_LABELS.poNumber}</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={14} className="px-4 py-8 text-center text-[var(--color-text-secondary)]">
                    Loading supplier records...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={14} className="px-4 py-10 text-center text-[var(--color-text-secondary)]">
                    No supplier records yet. Add your first supplier contact.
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
                      <SupplierStatusPill status={item.progress} />
                    </td>
                    <td className="px-4 py-3 text-right">{item.totalQty}</td>
                    <td className="px-4 py-3 text-right">{item.ordersGiven}</td>
                    <td className="px-4 py-3 text-right">
                      {formatCurrency(item.ordersGivenValue)}
                    </td>
                    <td className="px-4 py-3 text-right">{item.activePos}</td>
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
                        <span className="text-[var(--color-text-tertiary)]">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                      {item.poNumber ?? "—"}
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
            <Select
              label={EXCEL_DEAL_COLUMN_LABELS.progress}
              value={form.progress}
              onChange={(event) =>
                setForm({ ...form, progress: event.target.value as SupplierStatus })
              }
              options={SUPPLIER_STATUS_OPTIONS.map((option) => ({
                value: option.value,
                label: option.label,
              }))}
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
