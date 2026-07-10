"use client";

import type { CustomerDeliveryStatus, DealProgress } from "@prisma/client";
import Link from "next/link";
import { Fragment, useCallback, useEffect, useState } from "react";

import { OperationsCrossNav } from "@/components/operations/operations-cross-nav";
import { Select } from "@/components/shared/select";
import { StatusPill } from "@/components/shared/status-pill";
import { CUSTOMER_DELIVERY_STATUS_LABELS } from "@/lib/deals/constants";
import { formatCurrency, formatDate } from "@/lib/format";

type DeliveryLineItem = {
  id: string;
  brand: string;
  itemName: string;
  qty: number;
  amount: number;
  totalAmount: number;
};

type DeliveryItem = {
  id: string;
  companyName: string;
  brand: string | null;
  pic: string;
  contactTel: string | null;
  location: string | null;
  inquiry: string | null;
  progress: DealProgress;
  customerDeliveryStatus: CustomerDeliveryStatus | null;
  deliveryStatusLabel: string;
  expectedDeliveryDate: string;
  poNumber: string | null;
  poDate: string | null;
  dealTotal: number;
  currency: string;
  etaDays: number | null;
  etaLabel: string;
  daysRemaining: number;
  severity: "overdue" | "due_this_week" | "due_next_week";
  lineItems: DeliveryLineItem[];
  suppliers: { supplierName: string; category: string }[];
};

export function DeliveriesPage() {
  const [items, setItems] = useState<DeliveryItem[]>([]);
  const [summary, setSummary] = useState({
    overdue: 0,
    dueThisWeek: 0,
    dueNextWeek: 0,
    inTransit: 0,
  });
  const [windowDays, setWindowDays] = useState("14");
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    const response = await fetch(`/api/deliveries?window=${windowDays}`);
    const json = await response.json();
    setItems(json.items ?? []);
    setSummary(
      json.summary ?? {
        overdue: 0,
        dueThisWeek: 0,
        dueNextWeek: 0,
        inTransit: 0,
      },
    );
    setLoading(false);
  }, [windowDays]);

  useEffect(() => {
    void fetchItems();
  }, [fetchItems]);

  const severityRow = (severity: string) => {
    if (severity === "overdue") return "border-l-4 border-l-[var(--color-danger)]";
    if (severity === "due_this_week") return "border-l-4 border-l-[var(--color-warning)]";
    return "border-l-4 border-l-[var(--color-accent)]";
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--color-text-primary)]">
            Deliveries
          </h1>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            PO Received deals with expected delivery dates, ETA, and customer
            details pulled from the Deals tab.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <OperationsCrossNav active="/deliveries" />
          <Select
            label="Alert window"
            value={windowDays}
            onChange={(e) => setWindowDays(e.target.value)}
            options={[
              { value: "7", label: "7 days" },
              { value: "14", label: "14 days" },
              { value: "30", label: "30 days" },
            ]}
            className="w-36"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-4 shadow-[var(--shadow-md)]">
          <p className="text-sm text-[var(--color-danger)]">Overdue</p>
          <p className="text-2xl font-semibold">{summary.overdue}</p>
        </div>
        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-4 shadow-[var(--shadow-md)]">
          <p className="text-sm text-[var(--color-warning)]">Due this week</p>
          <p className="text-2xl font-semibold">{summary.dueThisWeek}</p>
        </div>
        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-4 shadow-[var(--shadow-md)]">
          <p className="text-sm text-[var(--color-text-secondary)]">Due next week</p>
          <p className="text-2xl font-semibold">{summary.dueNextWeek}</p>
        </div>
        <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-4 shadow-[var(--shadow-md)]">
          <p className="text-sm text-[var(--color-accent)]">On delivery</p>
          <p className="text-2xl font-semibold">{summary.inTransit}</p>
        </div>
      </div>

      <div className="overflow-x-auto surface">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-secondary)] text-[11px] uppercase text-[var(--color-text-secondary)]">
            <tr>
              <th className="px-4 py-3">Company</th>
              <th className="px-4 py-3">PIC</th>
              <th className="px-4 py-3">Location</th>
              <th className="px-4 py-3">Delivery Status</th>
              <th className="px-4 py-3">Expected Date</th>
              <th className="px-4 py-3">ETA</th>
              <th className="px-4 py-3">Progress</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-[var(--color-text-secondary)]">
                  Loading...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-[var(--color-text-secondary)]">
                  No upcoming deliveries in this window.
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <Fragment key={item.id}>
                  <tr
                    className={`border-b border-[var(--color-border-subtle)] hover:bg-[var(--color-bg-tertiary)] ${severityRow(item.severity)}`}
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={`/deals?deal=${item.id}`}
                        className="font-medium hover:text-[var(--color-accent)]"
                      >
                        {item.companyName}
                      </Link>
                      {item.brand ? (
                        <p className="text-xs text-[var(--color-text-secondary)]">{item.brand}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">{item.pic}</td>
                    <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                      {item.location ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      {item.customerDeliveryStatus
                        ? CUSTOMER_DELIVERY_STATUS_LABELS[item.customerDeliveryStatus]
                        : item.deliveryStatusLabel}
                    </td>
                    <td className="px-4 py-3">{formatDate(item.expectedDeliveryDate)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          item.etaDays !== null && item.etaDays < 0
                            ? "text-[var(--color-danger)]"
                            : item.etaDays !== null && item.etaDays <= 7
                              ? "text-[var(--color-warning)]"
                              : ""
                        }
                      >
                        {item.etaLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill kind="progress" value={item.progress} />
                    </td>
                    <td className="px-4 py-3 text-right font-medium">
                      {formatCurrency(item.dealTotal, item.currency)}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        className="text-xs text-[var(--color-accent)] hover:underline"
                        onClick={() =>
                          setExpandedId((current) =>
                            current === item.id ? null : item.id,
                          )
                        }
                      >
                        {expandedId === item.id ? "Hide" : "Details"}
                      </button>
                    </td>
                  </tr>
                  {expandedId === item.id ? (
                    <tr className="bg-[var(--color-bg-secondary)]">
                      <td colSpan={9} className="px-4 py-4">
                        <div className="grid gap-4 md:grid-cols-2">
                          <div>
                            <p className="text-xs font-semibold uppercase text-[var(--color-text-secondary)]">
                              Line items
                            </p>
                            <ul className="mt-2 space-y-1 text-sm">
                              {item.lineItems.map((line) => (
                                <li key={line.id}>
                                  {line.brand} — {line.itemName} · Qty {line.qty} ·{" "}
                                  {formatCurrency(line.totalAmount, item.currency)}
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <p className="text-xs font-semibold uppercase text-[var(--color-text-secondary)]">
                              Suppliers & contact
                            </p>
                            <ul className="mt-2 space-y-1 text-sm text-[var(--color-text-secondary)]">
                              {item.suppliers.map((supplier, index) => (
                                <li key={`${supplier.supplierName}-${index}`}>
                                  {supplier.supplierName} ({supplier.category})
                                </li>
                              ))}
                              {item.contactTel ? <li>Tel: {item.contactTel}</li> : null}
                              {item.poNumber ? <li>PO: {item.poNumber}</li> : null}
                              {item.poDate ? <li>PO Date: {formatDate(item.poDate)}</li> : null}
                              {item.inquiry ? <li className="mt-2">{item.inquiry}</li> : null}
                            </ul>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
