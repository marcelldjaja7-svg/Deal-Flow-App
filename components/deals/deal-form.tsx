"use client";

import type { CustomerDeliveryStatus, DealProgress, LostReason } from "@prisma/client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/shared/button";
import { CustomerPicker } from "@/components/deals/customer-picker";
import { Input } from "@/components/shared/input";
import { LineItemsEditor } from "@/components/deals/line-items-editor";
import { SuppliersEditor } from "@/components/deals/suppliers-editor";
import { Select } from "@/components/shared/select";
import {
  CUSTOMER_DELIVERY_STATUS_OPTIONS,
  DEAL_PROGRESS_OPTIONS,
  DELIVERY_TRACKED_PROGRESS,
  LOST_REASON_OPTIONS,
} from "@/lib/deals/constants";
import { formatEtaLabel } from "@/lib/deals/delivery-status";
import type { DealInput, DealListItem, LineItemDto } from "@/lib/deals/types";

type SimilarDeal = {
  id: string;
  companyName: string;
  inquiry: string | null;
  progress: string;
  similarity: "exact" | "company" | "fuzzy";
};

type DealFormProps = {
  initial?: DealListItem | null;
  onSubmit: (data: DealInput) => Promise<void>;
  onCancel: () => void;
  isSubmitting?: boolean;
  errors?: Record<string, string>;
  onPricingChanged?: () => void;
};

const emptyForm: DealInput = {
  companyName: "",
  pic: "",
  contactTel: "",
  contactEmail: "",
  location: "",
  inquiry: "",
  brand: "",
  progress: "inquiry",
  currency: "USD",
  tags: [],
  notes: "",
};

export function DealForm({
  initial,
  onSubmit,
  onCancel,
  isSubmitting,
  errors = {},
  onPricingChanged,
}: DealFormProps) {
  const [form, setForm] = useState<DealInput>(() =>
    initial
      ? {
          companyName: initial.companyName,
          pic: initial.pic,
          contactTel: initial.contactTel ?? "",
          contactEmail: initial.contactEmail ?? "",
          location: initial.location ?? "",
          inquiry: initial.inquiry ?? "",
          brand: initial.brand ?? "",
          progress: initial.progress,
          wonDate: initial.wonDate,
          lostReason: initial.lostReason,
          customerDeliveryStatus: initial.customerDeliveryStatus,
          expectedDeliveryDate: initial.expectedDeliveryDate,
          deliveryStart: initial.deliveryStart,
          deliveryEnd: initial.deliveryEnd,
          deliveryNotes: initial.deliveryNotes ?? "",
          poNumber: initial.poNumber ?? "",
          currency: initial.currency,
          inquiryDate: initial.inquiryDate,
          poDate: initial.poDate,
          tags: initial.tags,
          notes: initial.notes ?? "",
        }
      : emptyForm,
  );
  const [similarDeals, setSimilarDeals] = useState<SimilarDeal[]>([]);
  const [lineItems, setLineItems] = useState<LineItemDto[]>([]);
  const [duplicateDismissed, setDuplicateDismissed] = useState(false);
  const duplicateTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isCreate = !initial;

  useEffect(() => {
    if (!isCreate) {
      setSimilarDeals([]);
      return;
    }

    if (duplicateTimer.current) clearTimeout(duplicateTimer.current);

    if (!form.companyName.trim()) {
      setSimilarDeals([]);
      setDuplicateDismissed(false);
      return;
    }

    duplicateTimer.current = setTimeout(async () => {
      const params = new URLSearchParams({
        companyName: form.companyName.trim(),
      });
      if (form.inquiry?.trim()) params.set("inquiry", form.inquiry.trim());

      const response = await fetch(`/api/deals/check-duplicate?${params}`);
      if (!response.ok) return;
      const json = await response.json();
      setSimilarDeals(json.data ?? []);
      setDuplicateDismissed(false);
    }, 400);

    return () => {
      if (duplicateTimer.current) clearTimeout(duplicateTimer.current);
    };
  }, [form.companyName, form.inquiry, isCreate]);

  useEffect(() => {
    if (!initial?.id) return;
    void fetch(`/api/deals/${initial.id}`)
      .then((r) => r.json())
      .then((json) => setLineItems((json.data?.lineItems as LineItemDto[]) ?? []));
  }, [initial?.id]);

  const update = <K extends keyof DealInput>(key: K, value: DealInput[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isCreate && similarDeals.length > 0 && !duplicateDismissed) {
      return;
    }
    await onSubmit(form);
  };

  const showDeliveryFields = DELIVERY_TRACKED_PROGRESS.includes(
    form.progress ?? "inquiry",
  );

  const etaPreview = form.expectedDeliveryDate
    ? formatEtaLabel(
        Math.ceil(
          (new Date(form.expectedDeliveryDate).setHours(0, 0, 0, 0) -
            new Date().setHours(0, 0, 0, 0)) /
            (24 * 60 * 60 * 1000),
        ),
      )
    : "—";

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      {isCreate && similarDeals.length > 0 && !duplicateDismissed ? (
        <div className="rounded-lg border border-[var(--color-warning)] bg-[rgba(255,149,0,0.08)] px-4 py-3 text-sm">
          <p className="font-medium text-[var(--color-text-primary)]">
            Similar deal{similarDeals.length > 1 ? "s" : ""} found
          </p>
          <ul className="mt-2 space-y-1 text-[var(--color-text-secondary)]">
            {similarDeals.slice(0, 3).map((deal) => (
              <li key={deal.id}>
                <Link
                  className="text-[var(--color-accent)] hover:underline"
                  href={`/deals?deal=${deal.id}`}
                  target="_blank"
                >
                  {deal.companyName}
                </Link>
                {deal.inquiry ? ` — ${deal.inquiry.slice(0, 60)}` : null}
                <span className="ml-1 text-xs text-[var(--color-text-tertiary)]">
                  ({deal.similarity})
                </span>
              </li>
            ))}
          </ul>
          <Button
            className="mt-3"
            size="sm"
            type="button"
            variant="secondary"
            onClick={() => setDuplicateDismissed(true)}
          >
            Create anyway
          </Button>
        </div>
      ) : null}

      <CustomerPicker
        onSelect={(customer) => {
          update("companyName", customer.companyName);
          update("pic", customer.pic);
          update("contactTel", customer.contactTel ?? "");
          update("contactEmail", customer.contactEmail ?? "");
          update("location", customer.location ?? "");
          update("brand", customer.brand ?? "");
        }}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Company Name *"
          name="companyName"
          value={form.companyName}
          onChange={(event) => update("companyName", event.target.value)}
          error={errors.companyName}
          required
        />
        <Input
          label="PIC *"
          name="pic"
          value={form.pic}
          onChange={(event) => update("pic", event.target.value)}
          error={errors.pic}
          required
        />
        <Input
          label="Contact Tel"
          name="contactTel"
          value={form.contactTel ?? ""}
          onChange={(event) => update("contactTel", event.target.value)}
        />
        <Input
          label="Contact Email"
          name="contactEmail"
          type="email"
          value={form.contactEmail ?? ""}
          onChange={(event) => update("contactEmail", event.target.value)}
          error={errors.contactEmail}
        />
        <Input
          label="Project Location"
          name="location"
          value={form.location ?? ""}
          onChange={(event) => update("location", event.target.value)}
        />
        <Input
          label="Brand"
          name="brand"
          value={form.brand ?? ""}
          onChange={(event) => update("brand", event.target.value)}
        />
        <Input
          label="PO Number"
          name="poNumber"
          value={form.poNumber ?? ""}
          onChange={(event) => update("poNumber", event.target.value)}
        />
      </div>

      <div>
        <label className="mb-1.5 block text-[13px] font-medium text-[var(--color-text-secondary)]">
          Inquiry
        </label>
        <textarea
          className="min-h-24 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)] focus:ring-3 focus:ring-[rgba(0,113,227,0.2)]"
          value={form.inquiry ?? ""}
          onChange={(event) => update("inquiry", event.target.value)}
        />
      </div>

      <Select
        label="Progress"
        name="progress"
        value={form.progress}
        onChange={(event) =>
          update("progress", event.target.value as DealProgress)
        }
        options={DEAL_PROGRESS_OPTIONS.map((option) => ({
          value: option.value,
          label: option.label,
        }))}
        error={errors.progress}
      />

      {form.progress === "no_response" ? (
        <Select
          label="Reason *"
          name="lostReason"
          value={form.lostReason ?? ""}
          onChange={(event) =>
            update("lostReason", event.target.value as LostReason)
          }
          options={[
            { value: "", label: "Select reason" },
            ...LOST_REASON_OPTIONS.map((option) => ({
              value: option.value,
              label: option.label,
            })),
          ]}
          error={errors.lostReason}
        />
      ) : null}

      {showDeliveryFields ? (
        <div className="grid gap-4 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-secondary)] p-4 sm:grid-cols-2">
          <Input
            label="Inquiry Date"
            name="inquiryDate"
            type="date"
            value={form.inquiryDate?.slice(0, 10) ?? ""}
            onChange={(event) =>
              update(
                "inquiryDate",
                event.target.value
                  ? new Date(event.target.value).toISOString()
                  : null,
              )
            }
          />
          <Input
            label="PO Date"
            name="poDate"
            type="date"
            value={form.poDate?.slice(0, 10) ?? ""}
            onChange={(event) =>
              update(
                "poDate",
                event.target.value ? new Date(event.target.value).toISOString() : null,
              )
            }
          />
          <Select
            label="Delivery Status *"
            name="customerDeliveryStatus"
            value={form.customerDeliveryStatus ?? ""}
            onChange={(event) =>
              update(
                "customerDeliveryStatus",
                (event.target.value || null) as CustomerDeliveryStatus | null,
              )
            }
            options={[
              { value: "", label: "Select status" },
              ...CUSTOMER_DELIVERY_STATUS_OPTIONS.map((option) => ({
                value: option.value,
                label: option.label,
              })),
            ]}
            error={errors.customerDeliveryStatus}
          />
          <Input
            label="Expected Delivery Date *"
            name="expectedDeliveryDate"
            type="date"
            value={form.expectedDeliveryDate?.slice(0, 10) ?? ""}
            onChange={(event) =>
              update(
                "expectedDeliveryDate",
                event.target.value
                  ? new Date(event.target.value).toISOString()
                  : null,
              )
            }
            error={errors.expectedDeliveryDate}
          />
          <div className="sm:col-span-2">
            <p className="text-[13px] text-[var(--color-text-secondary)]">
              Automatic ETA from today: <span className="font-medium text-[var(--color-text-primary)]">{etaPreview}</span>
            </p>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-[13px] font-medium text-[var(--color-text-secondary)]">
              Delivery Notes
            </label>
            <textarea
              className="min-h-20 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)] focus:ring-3 focus:ring-[rgba(0,113,227,0.2)]"
              value={form.deliveryNotes ?? ""}
              onChange={(event) => update("deliveryNotes", event.target.value)}
            />
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Inquiry Date"
            name="inquiryDate"
            type="date"
            value={form.inquiryDate?.slice(0, 10) ?? ""}
            onChange={(event) =>
              update(
                "inquiryDate",
                event.target.value
                  ? new Date(event.target.value).toISOString()
                  : null,
              )
            }
          />
        </div>
      )}

      <div className="rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-muted)] p-4">
        {initial?.id ? (
          <LineItemsEditor
            dealId={initial.id}
            currency={form.currency ?? "USD"}
            onChanged={() => {
              onPricingChanged?.();
              void fetch(`/api/deals/${initial.id}`)
                .then((r) => r.json())
                .then((json) =>
                  setLineItems((json.data?.lineItems as LineItemDto[]) ?? []),
                );
            }}
          />
        ) : (
          <Input
            label="Deal Value (pricing)"
            name="dealTotal"
            type="number"
            min="0"
            step="0.01"
            placeholder="0.00"
            value={form.dealTotal ?? ""}
            onChange={(event) =>
              update(
                "dealTotal",
                event.target.value === "" ? undefined : Number(event.target.value),
              )
            }
            error={errors.dealTotal}
          />
        )}
        {!initial?.id ? (
          <p className="mt-1.5 text-[11px] text-[var(--color-text-tertiary)]">
            Set a total value now, or add detailed line items after saving the deal.
          </p>
        ) : null}
      </div>

      {initial?.id ? (
        <div className="rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-muted)] p-4">
          <SuppliersEditor
            dealId={initial.id}
            lineItems={lineItems}
            currency={form.currency ?? "USD"}
          />
        </div>
      ) : null}

      <div>
        <label className="mb-1.5 block text-[13px] font-medium text-[var(--color-text-secondary)]">
          Notes
        </label>
        <textarea
          className="min-h-20 w-full rounded-lg border border-[var(--color-border)] bg-white px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)] focus:ring-3 focus:ring-[rgba(0,113,227,0.2)]"
          value={form.notes ?? ""}
          onChange={(event) => update("notes", event.target.value)}
        />
      </div>

      <div className="flex justify-end gap-2">
        <Button variant="secondary" type="button" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting || (isCreate && similarDeals.length > 0 && !duplicateDismissed)}>
          {isSubmitting ? "Saving..." : initial ? "Update Deal" : "Create Deal"}
        </Button>
      </div>
    </form>
  );
}
