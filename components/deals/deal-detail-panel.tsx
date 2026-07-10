"use client";

import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/shared/button";
import { Input } from "@/components/shared/input";
import { SlideOver } from "@/components/shared/slide-over";
import { StatusPill } from "@/components/shared/status-pill";
import {
  CUSTOMER_DELIVERY_STATUS_LABELS,
  LOST_REASON_LABELS,
} from "@/lib/deals/constants";
import type { DealDetail, LineItemInput, SupplierItemInput } from "@/lib/deals/types";
import { formatCurrency, formatDate } from "@/lib/format";

type DealDetailPanelProps = {
  dealId: string | null;
  open: boolean;
  onClose: () => void;
  onEdit: (deal: DealDetail) => void;
  onDelete: (deal: DealDetail) => void;
  onUpdated: () => void;
  refreshKey?: number;
};

const emptyLineItem: LineItemInput = {
  brand: "",
  itemName: "",
  qty: 1,
  unitPrice: 0,
  taxPercent: 0,
};

const emptySupplier: SupplierItemInput = {
  supplierName: "",
  category: "",
};

function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3 border-b border-[var(--color-border-subtle)] pb-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
          {title}
        </h3>
        {action}
      </div>
      {children}
    </section>
  );
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[120px_1fr] gap-2 text-sm">
      <span className="text-[var(--color-text-secondary)]">{label}</span>
      <span className="text-[var(--color-text-primary)]">{value || "—"}</span>
    </div>
  );
}

export function DealDetailPanel({
  dealId,
  open,
  onClose,
  onEdit,
  onDelete,
  onUpdated,
  refreshKey = 0,
}: DealDetailPanelProps) {
  const [deal, setDeal] = useState<DealDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lineItemForm, setLineItemForm] = useState<LineItemInput>(emptyLineItem);
  const [supplierForm, setSupplierForm] = useState<SupplierItemInput>(emptySupplier);
  const [showLineForm, setShowLineForm] = useState(false);
  const [showSupplierForm, setShowSupplierForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchDeal = useCallback(async () => {
    if (!dealId) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/deals/${dealId}`);
      if (!response.ok) throw new Error("Failed to load deal");
      const json = await response.json();
      setDeal(json.data as DealDetail);
    } catch (err) {
      console.error(err);
      setError("Unable to load deal details.");
    } finally {
      setLoading(false);
    }
  }, [dealId]);

  useEffect(() => {
    if (open && dealId) {
      void fetchDeal();
    } else {
      setDeal(null);
      setShowLineForm(false);
      setShowSupplierForm(false);
      setLineItemForm(emptyLineItem);
      setSupplierForm(emptySupplier);
    }
  }, [open, dealId, fetchDeal, refreshKey]);

  const applyDealUpdate = (updated: DealDetail) => {
    setDeal(updated);
    onUpdated();
  };

  const handleAddLineItem = async () => {
    if (!deal) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/deals/${deal.id}/line-items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(lineItemForm),
      });
      const json = await response.json();
      if (!response.ok) {
        setError(json.error ?? "Failed to add line item");
        return;
      }
      applyDealUpdate(json.deal as DealDetail);
      setLineItemForm(emptyLineItem);
      setShowLineForm(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLineItem = async (lineItemId: string) => {
    if (!deal || !window.confirm("Delete this line item?")) return;
    const response = await fetch(
      `/api/deals/${deal.id}/line-items/${lineItemId}`,
      { method: "DELETE" },
    );
    const json = await response.json();
    if (response.ok) applyDealUpdate(json.deal as DealDetail);
  };

  const handleAddSupplier = async () => {
    if (!deal) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/deals/${deal.id}/suppliers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(supplierForm),
      });
      const json = await response.json();
      if (!response.ok) {
        setError(json.error ?? "Failed to add supplier");
        return;
      }
      applyDealUpdate(json.deal as DealDetail);
      setSupplierForm(emptySupplier);
      setShowSupplierForm(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSupplier = async (supplierId: string) => {
    if (!deal || !window.confirm("Remove this supplier?")) return;
    const response = await fetch(
      `/api/deals/${deal.id}/suppliers/${supplierId}`,
      { method: "DELETE" },
    );
    const json = await response.json();
    if (response.ok) applyDealUpdate(json.deal as DealDetail);
  };

  return (
    <SlideOver
      open={open}
      title={deal?.companyName ?? "Deal Details"}
      subtitle={deal ? `${deal.pic} · ${deal.brand ?? "No brand"}` : undefined}
      onClose={onClose}
      footer={
        deal ? (
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={() => onEdit(deal)}>
              Edit Deal
            </Button>
            <Button variant="danger" onClick={() => onDelete(deal)}>
              Delete
            </Button>
          </div>
        ) : null
      }
    >
      {loading ? (
        <p className="text-sm text-[var(--color-text-secondary)]">Loading...</p>
      ) : error ? (
        <p className="text-sm text-[var(--color-danger)]">{error}</p>
      ) : deal ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill kind="progress" value={deal.progress} />
            {deal.customerDeliveryStatus ? (
              <span className="text-xs text-[var(--color-text-secondary)]">
                {CUSTOMER_DELIVERY_STATUS_LABELS[deal.customerDeliveryStatus]}
              </span>
            ) : null}
            <span className="ml-auto text-base font-semibold text-[var(--color-text-primary)]">
              {formatCurrency(deal.dealTotal, deal.currency)}
            </span>
          </div>

          <Section title="Commercial">
            <div className="space-y-2">
              <DetailRow label="Customer PO" value={deal.poNumber} />
              {deal.supplierPoNumbers.length > 0 ? (
                <DetailRow
                  label="Supplier POs"
                  value={deal.supplierPoNumbers.join(", ")}
                />
              ) : null}
              <DetailRow label="Inquiry Date" value={formatDate(deal.inquiryDate)} />
              <DetailRow label="PO Date" value={formatDate(deal.poDate)} />
              {deal.expectedDeliveryDate ? (
                <>
                  <DetailRow
                    label="Expected Delivery"
                    value={formatDate(deal.expectedDeliveryDate)}
                  />
                  <DetailRow label="ETA" value={deal.etaLabel} />
                </>
              ) : null}
              {deal.lostReason ? (
                <DetailRow
                  label="Reason"
                  value={LOST_REASON_LABELS[deal.lostReason]}
                />
              ) : null}
            </div>
          </Section>

          <Section title="Contact">
            <div className="space-y-2">
              <DetailRow label="PIC" value={deal.pic} />
              <DetailRow label="Tel" value={deal.contactTel} />
              <DetailRow label="Email" value={deal.contactEmail} />
              <DetailRow label="Location" value={deal.location} />
            </div>
          </Section>

          <Section title="Inquiry">
            <p className="text-sm text-[var(--color-text-primary)]">
              {deal.inquiry || "No inquiry recorded."}
            </p>
          </Section>

          <Section
            title="Line Items"
            action={
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setShowLineForm((value) => !value)}
              >
                + Add
              </Button>
            }
          >
            {showLineForm ? (
              <div className="space-y-3 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-secondary)] p-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    label="Brand"
                    value={lineItemForm.brand}
                    onChange={(e) =>
                      setLineItemForm({ ...lineItemForm, brand: e.target.value })
                    }
                  />
                  <Input
                    label="Item Name"
                    value={lineItemForm.itemName}
                    onChange={(e) =>
                      setLineItemForm({ ...lineItemForm, itemName: e.target.value })
                    }
                  />
                  <Input
                    label="Qty"
                    type="number"
                    min="0"
                    value={lineItemForm.qty}
                    onChange={(e) =>
                      setLineItemForm({
                        ...lineItemForm,
                        qty: Number(e.target.value),
                      })
                    }
                  />
                  <Input
                    label="Unit Price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={lineItemForm.unitPrice}
                    onChange={(e) =>
                      setLineItemForm({
                        ...lineItemForm,
                        unitPrice: Number(e.target.value),
                      })
                    }
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setShowLineForm(false)}>
                    Cancel
                  </Button>
                  <Button size="sm" disabled={saving} onClick={handleAddLineItem}>
                    Save Item
                  </Button>
                </div>
              </div>
            ) : null}

            {deal.lineItems.length === 0 ? (
              <p className="text-sm text-[var(--color-text-secondary)]">No line items yet.</p>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-[var(--color-border-subtle)]">
                <table className="min-w-full text-left text-sm">
                  <thead className="bg-[var(--color-bg-secondary)] text-[11px] uppercase text-[var(--color-text-secondary)]">
                    <tr>
                      <th className="px-3 py-2">Brand</th>
                      <th className="px-3 py-2">Item</th>
                      <th className="px-3 py-2 text-right">Qty</th>
                      <th className="px-3 py-2 text-right">Price</th>
                      <th className="px-3 py-2 text-right">Total</th>
                      <th className="px-3 py-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {deal.lineItems.map((item) => (
                      <tr key={item.id} className="border-t border-[var(--color-border-subtle)]">
                        <td className="px-3 py-2">{item.brand}</td>
                        <td className="px-3 py-2">{item.itemName}</td>
                        <td className="px-3 py-2 text-right">{item.qty}</td>
                        <td className="px-3 py-2 text-right">
                          {formatCurrency(item.unitPrice, deal.currency)}
                        </td>
                        <td className="px-3 py-2 text-right font-medium">
                          {formatCurrency(item.totalAmount, deal.currency)}
                        </td>
                        <td className="px-3 py-2 text-right">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDeleteLineItem(item.id)}
                          >
                            Delete
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>

          <Section
            title="Suppliers"
            action={
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setShowSupplierForm((value) => !value)}
              >
                + Add
              </Button>
            }
          >
            {showSupplierForm ? (
              <div className="space-y-3 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-secondary)] p-3">
                <Input
                  label="Supplier"
                  value={supplierForm.supplierName}
                  onChange={(e) =>
                    setSupplierForm({ ...supplierForm, supplierName: e.target.value })
                  }
                />
                <Input
                  label="Category"
                  value={supplierForm.category}
                  onChange={(e) =>
                    setSupplierForm({ ...supplierForm, category: e.target.value })
                  }
                />
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setShowSupplierForm(false)}>
                    Cancel
                  </Button>
                  <Button size="sm" disabled={saving} onClick={handleAddSupplier}>
                    Save Supplier
                  </Button>
                </div>
              </div>
            ) : null}

            {deal.supplierItems.length === 0 ? (
              <p className="text-sm text-[var(--color-text-secondary)]">No suppliers yet.</p>
            ) : (
              <ul className="space-y-2">
                {deal.supplierItems.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between rounded-lg border border-[var(--color-border-subtle)] px-3 py-2 text-sm"
                  >
                    <div>
                      <p className="font-medium">{item.supplierName}</p>
                      <p className="text-[var(--color-text-secondary)]">{item.category}</p>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDeleteSupplier(item.id)}
                    >
                      Remove
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      ) : null}
    </SlideOver>
  );
}
