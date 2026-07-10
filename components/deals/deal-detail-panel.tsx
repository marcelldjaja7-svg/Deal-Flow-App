"use client";

import type { BacklogPriority, BacklogReason, SupplierStatus } from "@prisma/client";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/shared/button";
import { Input } from "@/components/shared/input";
import { Modal } from "@/components/shared/modal";
import { Select } from "@/components/shared/select";
import { SlideOver } from "@/components/shared/slide-over";
import { StatusPill } from "@/components/shared/status-pill";
import { SupplierStatusPill } from "@/components/shared/supplier-status-pill";
import {
  BACKLOG_PRIORITY_OPTIONS,
  BACKLOG_REASON_LABELS,
  BACKLOG_REASON_OPTIONS,
  DELIVERY_REQUIRED_PROGRESS,
  LOST_REASON_LABELS,
  SUPPLIER_STATUS_OPTIONS,
  WON_DEAL_PROGRESS,
} from "@/lib/deals/constants";
import type {
  DealDetail,
  LineItemInput,
  SupplierItemInput,
} from "@/lib/deals/types";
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
  itemDescription: "",
  status: "waiting_quote",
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
  const [showBacklogModal, setShowBacklogModal] = useState(false);
  const [backlogReason, setBacklogReason] = useState<BacklogReason>("waiting_quote");
  const [backlogPriority, setBacklogPriority] = useState<BacklogPriority>("medium");
  const [backlogNotes, setBacklogNotes] = useState("");
  const [backlogFollowUp, setBacklogFollowUp] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [showPromotePrompt, setShowPromotePrompt] = useState(false);
  const [showProgressPrompt, setShowProgressPrompt] = useState(false);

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

  const applyDealUpdate = (updated: DealDetail, extraNotice?: string) => {
    setDeal(updated);
    if (extraNotice) setNotice(extraNotice);
    onUpdated();
  };

  const handlePromoteFromBacklog = async () => {
    if (!deal?.backlog) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/backlog/${deal.backlog.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "promote" }),
      });
      if (!response.ok) {
        const json = await response.json();
        setError(json.error ?? "Failed to promote from backlog");
        return;
      }
      setShowPromotePrompt(false);
      await fetchDeal();
      onUpdated();
    } finally {
      setSaving(false);
    }
  };

  const handleAdvanceToOnDelivery = async () => {
    if (!deal) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/deals/${deal.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ progress: "on_delivery" }),
      });
      if (!response.ok) {
        setError("Failed to update deal progress");
        return;
      }
      setShowProgressPrompt(false);
      await fetchDeal();
      onUpdated();
    } finally {
      setSaving(false);
    }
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
      if (json.warnings?.length) {
        setNotice(json.warnings.join(" "));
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
    if (response.ok) {
      if (json.warnings?.length) setNotice(json.warnings.join(" "));
      applyDealUpdate(json.deal as DealDetail);
    }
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
        setError(json.error ?? "Failed to add supplier item");
        return;
      }
      applyDealUpdate(json.deal as DealDetail);
      setSupplierForm(emptySupplier);
      setShowSupplierForm(false);
    } finally {
      setSaving(false);
    }
  };

  const handleSupplierStatusChange = async (
    supplierId: string,
    status: SupplierStatus,
  ) => {
    if (!deal) return;
    const response = await fetch(
      `/api/deals/${deal.id}/suppliers/${supplierId}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      },
    );
    const json = await response.json();
    if (response.ok) {
      applyDealUpdate(json.deal as DealDetail);
      if (json.suggestPromoteBacklog) setShowPromotePrompt(true);
      if (json.suggestProgressOnDelivery) setShowProgressPrompt(true);
    }
  };

  const handleDeleteSupplier = async (supplierId: string) => {
    if (!deal || !window.confirm("Delete this supplier item?")) return;
    const response = await fetch(
      `/api/deals/${deal.id}/suppliers/${supplierId}`,
      { method: "DELETE" },
    );
    const json = await response.json();
    if (response.ok) applyDealUpdate(json.deal as DealDetail);
  };

  const handleMoveToBacklog = async () => {
    if (!deal) return;
    setSaving(true);
    setError(null);
    try {
      const response = await fetch("/api/backlog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dealId: deal.id,
          reason: backlogReason,
          priority: backlogPriority,
          notes: backlogNotes || undefined,
          followUpDate: backlogFollowUp || undefined,
        }),
      });
      const json = await response.json();
      if (!response.ok) {
        setError(json.error ?? json.errors?.general ?? "Failed to move to backlog");
        return;
      }
      setShowBacklogModal(false);
      setBacklogNotes("");
      setBacklogFollowUp("");
      onUpdated();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const showDelivery = deal
    ? DELIVERY_REQUIRED_PROGRESS.includes(deal.progress)
    : false;

  return (
    <>
    <SlideOver
      open={open}
      title={deal?.companyName ?? "Deal Details"}
      subtitle={deal ? `${deal.pic} · ${deal.brand ?? "No brand"}` : undefined}
      onClose={onClose}
      footer={
        deal ? (
          <div className="flex flex-wrap justify-end gap-2">
            {!deal.isBacklogged ? (
              <Button variant="secondary" onClick={() => setShowBacklogModal(true)}>
                Move to Backlog
              </Button>
            ) : null}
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
          {notice ? (
            <p className="rounded-lg border border-[#f0d78c] bg-[#fff8e6] px-3 py-2 text-sm text-[#9a6700]">
              {notice}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill kind="progress" value={deal.progress} />
            {deal.isBacklogged ? (
              <span className="inline-flex items-center rounded-[var(--radius-sm)] border border-[#f0d78c] bg-[#fff8e6] px-2 py-0.5 text-[11px] font-semibold tracking-wide text-[#9a6700]">
                Backlog
              </span>
            ) : null}
            <span className="ml-auto text-base font-semibold text-[var(--color-text-primary)]">
              {formatCurrency(deal.dealTotal, deal.currency)}
            </span>
          </div>

          {deal.isBacklogged && deal.backlog ? (
            <Section
              title="Backlog"
              action={
                <Button size="sm" disabled={saving} onClick={handlePromoteFromBacklog}>
                  Promote
                </Button>
              }
            >
              <div className="space-y-2">
                <DetailRow
                  label="Reason"
                  value={BACKLOG_REASON_LABELS[deal.backlog.reason]}
                />
                <DetailRow
                  label="Priority"
                  value={
                    BACKLOG_PRIORITY_OPTIONS.find(
                      (option) => option.value === deal.backlog?.priority,
                    )?.label ?? deal.backlog.priority
                  }
                />
                <DetailRow
                  label="Follow-up"
                  value={formatDate(deal.backlog.followUpDate)}
                />
                {deal.backlog.notes ? (
                  <DetailRow label="Notes" value={deal.backlog.notes} />
                ) : null}
              </div>
            </Section>
          ) : null}

          <Section title="Commercial">
            <div className="space-y-2">
              <DetailRow label="Customer PO" value={deal.poNumber} />
              {deal.supplierPoNumbers.length > 0 ? (
                <DetailRow
                  label="Supplier POs"
                  value={deal.supplierPoNumbers.join(", ")}
                />
              ) : null}
              <DetailRow label="Procurement" value={deal.procurementLabel} />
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
            {deal.brand ? (
              <p className="text-sm text-[var(--color-text-secondary)]">
                Brand: {deal.brand}
              </p>
            ) : null}
            {deal.notes ? (
              <p className="text-sm text-[var(--color-text-secondary)]">
                Notes: {deal.notes}
              </p>
            ) : null}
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
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowLineForm(false)}
                  >
                    Cancel
                  </Button>
                  <Button size="sm" disabled={saving} onClick={handleAddLineItem}>
                    Save Item
                  </Button>
                </div>
              </div>
            ) : null}

            {deal.lineItems.length === 0 ? (
              <p className="text-sm text-[var(--color-text-secondary)]">
                No line items yet.
              </p>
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
                      <tr
                        key={item.id}
                        className="border-t border-[var(--color-border-subtle)]"
                      >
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
            title="Supplier Pipeline"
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
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    label="Supplier"
                    value={supplierForm.supplierName}
                    onChange={(e) =>
                      setSupplierForm({
                        ...supplierForm,
                        supplierName: e.target.value,
                      })
                    }
                  />
                  <Input
                    label="Item"
                    value={supplierForm.itemDescription}
                    onChange={(e) =>
                      setSupplierForm({
                        ...supplierForm,
                        itemDescription: e.target.value,
                      })
                    }
                  />
                  <Select
                    label="Status"
                    value={supplierForm.status ?? "waiting_quote"}
                    onChange={(e) =>
                      setSupplierForm({
                        ...supplierForm,
                        status: e.target.value as SupplierStatus,
                      })
                    }
                    options={SUPPLIER_STATUS_OPTIONS.map((option) => ({
                      value: option.value,
                      label: option.label,
                    }))}
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowSupplierForm(false)}
                  >
                    Cancel
                  </Button>
                  <Button size="sm" disabled={saving} onClick={handleAddSupplier}>
                    Save Supplier
                  </Button>
                </div>
              </div>
            ) : null}

            {deal.supplierItems.length === 0 ? (
              <p className="text-sm text-[var(--color-text-secondary)]">
                No supplier pipeline items yet.
              </p>
            ) : (
              <div className="space-y-3">
                {deal.supplierItems.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-[var(--color-border-subtle)] p-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-medium text-[var(--color-text-primary)]">
                          {item.supplierName}
                        </p>
                        <p className="text-sm text-[var(--color-text-secondary)]">
                          {item.itemDescription}
                        </p>
                      </div>
                      <SupplierStatusPill status={item.status} />
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <select
                        aria-label={`Update status for ${item.supplierName}`}
                        className="rounded border border-[var(--color-border)] bg-white px-2 py-1 text-xs"
                        value={item.status}
                        onChange={(e) =>
                          handleSupplierStatusChange(
                            item.id,
                            e.target.value as SupplierStatus,
                          )
                        }
                      >
                        {SUPPLIER_STATUS_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                      {item.expectedDeliveryDate ? (
                        <span className="text-xs text-[var(--color-text-secondary)]">
                          Expected: {formatDate(item.expectedDeliveryDate)}
                        </span>
                      ) : null}
                      <Button
                        size="sm"
                        variant="ghost"
                        className="ml-auto"
                        onClick={() => handleDeleteSupplier(item.id)}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Section>

          {showDelivery ? (
            <Section title="Delivery Period">
              <div className="space-y-2">
                <DetailRow
                  label="Start"
                  value={formatDate(deal.deliveryStart)}
                />
                <DetailRow label="End" value={formatDate(deal.deliveryEnd)} />
                <DetailRow label="Notes" value={deal.deliveryNotes} />
              </div>
            </Section>
          ) : null}

          {WON_DEAL_PROGRESS.includes(deal.progress) ? (
            <Section title="Won">
              <div className="space-y-2">
                <DetailRow label="Won Date" value={formatDate(deal.wonDate)} />
              </div>
            </Section>
          ) : null}

          {deal.progress === "lost" ? (
            <Section title="Lost">
              <div className="space-y-2">
                <DetailRow
                  label="Reason"
                  value={
                    deal.lostReason
                      ? LOST_REASON_LABELS[deal.lostReason]
                      : "—"
                  }
                />
              </div>
            </Section>
          ) : null}

          <Section title="Activity">
            {deal.activities.length === 0 ? (
              <p className="text-sm text-[var(--color-text-secondary)]">
                No activity yet.
              </p>
            ) : (
              <ul className="space-y-3">
                {deal.activities.map((activity) => (
                  <li
                    key={activity.id}
                    className="border-l-2 border-[var(--color-border-subtle)] pl-3"
                  >
                    <p className="text-sm text-[var(--color-text-primary)]">
                      {activity.actionType === "created" && "Deal created"}
                      {activity.actionType === "updated" &&
                        (activity.newValue || "Deal updated")}
                      {activity.actionType === "status_change" &&
                        `${activity.fieldName}: ${activity.oldValue} → ${activity.newValue}`}
                      {activity.actionType === "note_added" && "Note added"}
                    </p>
                    <p className="text-xs text-[var(--color-text-tertiary)]">
                      {formatDate(activity.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      ) : null}
    </SlideOver>

    <Modal
      open={showBacklogModal}
      title="Move to Backlog"
      onClose={() => setShowBacklogModal(false)}
    >
      <div className="space-y-4">
        <p className="text-sm text-[var(--color-text-secondary)]">
          Park this deal until a blocker is resolved. It will be hidden from the
          active pipeline.
        </p>
        <Select
          label="Reason"
          value={backlogReason}
          onChange={(e) => setBacklogReason(e.target.value as BacklogReason)}
          options={BACKLOG_REASON_OPTIONS.map((option) => ({
            value: option.value,
            label: option.label,
          }))}
        />
        <Select
          label="Priority"
          value={backlogPriority}
          onChange={(e) => setBacklogPriority(e.target.value as BacklogPriority)}
          options={BACKLOG_PRIORITY_OPTIONS.map((option) => ({
            value: option.value,
            label: option.label,
          }))}
        />
        <Input
          label="Follow-up date"
          type="date"
          value={backlogFollowUp}
          onChange={(e) => setBacklogFollowUp(e.target.value)}
        />
        <Input
          label="Notes"
          value={backlogNotes}
          onChange={(e) => setBacklogNotes(e.target.value)}
        />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setShowBacklogModal(false)}>
            Cancel
          </Button>
          <Button disabled={saving} onClick={handleMoveToBacklog}>
            Move to Backlog
          </Button>
        </div>
      </div>
    </Modal>

    <Modal
      open={showPromotePrompt}
      title="Promote from backlog?"
      onClose={() => setShowPromotePrompt(false)}
    >
      <div className="space-y-4">
        <p className="text-sm text-[var(--color-text-secondary)]">
          A supplier quote was received while this deal was in backlog for
          waiting on quotes. Promote it back to the active pipeline?
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setShowPromotePrompt(false)}>
            Not now
          </Button>
          <Button disabled={saving} onClick={handlePromoteFromBacklog}>
            Promote
          </Button>
        </div>
      </div>
    </Modal>

    <Modal
      open={showProgressPrompt}
      title="Advance deal progress?"
      onClose={() => setShowProgressPrompt(false)}
    >
      <div className="space-y-4">
        <p className="text-sm text-[var(--color-text-secondary)]">
          A supplier item is now on delivery. Move deal progress to On
          Delivery?
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setShowProgressPrompt(false)}>
            Not now
          </Button>
          <Button disabled={saving} onClick={handleAdvanceToOnDelivery}>
            Set On Delivery
          </Button>
        </div>
      </div>
    </Modal>
  </>
  );
}
