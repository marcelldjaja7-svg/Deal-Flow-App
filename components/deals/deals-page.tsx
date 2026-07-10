"use client";

import type { DealProgress } from "@prisma/client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { DealDetailPanel } from "@/components/deals/deal-detail-panel";
import { DealsKanban } from "@/components/deals/deals-kanban";
import { DealForm } from "@/components/deals/deal-form";
import { Button } from "@/components/shared/button";
import { Input } from "@/components/shared/input";
import { Modal } from "@/components/shared/modal";
import { Select } from "@/components/shared/select";
import { ShortcutHelpModal } from "@/components/shared/shortcut-help-modal";
import { StatusPill } from "@/components/shared/status-pill";
import {
  DEAL_PROGRESS_OPTIONS,
  DEAL_STATUS_OPTIONS,
  EXCEL_DEAL_COLUMN_LABELS,
  SORTABLE_DEAL_FIELDS,
} from "@/lib/deals/constants";
import type { DealInput, DealListItem, DealListResponse } from "@/lib/deals/types";
import { formatCurrency } from "@/lib/format";

type DealsPageProps = {
  initialData: DealListResponse;
};

type ModalMode = "create" | "edit" | null;

export function DealsPage({ initialData }: DealsPageProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [data, setData] = useState(initialData);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [editingDeal, setEditingDeal] = useState<DealListItem | null>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [detailDealId, setDetailDealId] = useState<string | null>(
    () => searchParams.get("deal"),
  );
  const [detailRefreshKey, setDetailRefreshKey] = useState(0);
  const [savedViews, setSavedViews] = useState<
    { id: string; name: string; filters: Record<string, string>; sort: { field: string; order: string } }[]
  >([]);
  const [shortcutHelpOpen, setShortcutHelpOpen] = useState(false);

  const queryString = searchParams.toString();

  const filters = useMemo(
    () => ({
      search: searchParams.get("search") ?? "",
      progress: searchParams.get("progress") ?? "",
      status: searchParams.get("status") ?? "",
      sort: searchParams.get("sort") ?? "updatedAt",
      order: searchParams.get("order") ?? "desc",
      page: searchParams.get("page") ?? "1",
      view: searchParams.get("view") ?? "table",
    }),
    [searchParams],
  );

  const isKanban = filters.view === "kanban";

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());

      Object.entries(updates).forEach(([key, value]) => {
        if (!value) params.delete(key);
        else params.set(key, value);
      });

      router.push(`${pathname}?${params.toString()}`);
    },
    [pathname, router, searchParams],
  );

  const fetchDeals = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams(queryString);
      if (isKanban) {
        params.set("pageSize", "100");
        params.delete("page");
      }
      const response = await fetch(`/api/deals?${params.toString()}`);
      if (!response.ok) throw new Error("Failed to fetch deals");
      const json = (await response.json()) as DealListResponse;
      setData(json);
      setSelectedIds([]);
    } catch (error) {
      console.error(error);
      setMessage("Failed to load deals.");
    } finally {
      setIsLoading(false);
    }
  }, [queryString, isKanban]);

  useEffect(() => {
    setDetailDealId(searchParams.get("deal"));
  }, [searchParams]);

  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    void fetchDeals();
  }, [fetchDeals, queryString]);

  useEffect(() => {
    void fetch("/api/saved-views?entityType=deals")
      .then((r) => r.json())
      .then((json) => setSavedViews(json.data ?? []));
  }, []);

  const toggleSort = (field: (typeof SORTABLE_DEAL_FIELDS)[number]) => {
    const isCurrent = filters.sort === field;
    const nextOrder = isCurrent && filters.order === "asc" ? "desc" : "asc";
    updateParams({ sort: field, order: nextOrder, page: "1" });
  };

  const sortIndicator = (field: string) => {
    if (filters.sort !== field) return "";
    return filters.order === "asc" ? " ↑" : " ↓";
  };

  const openDetailPanel = (deal: DealListItem) => {
    setDetailDealId(deal.id);
    updateParams({ deal: deal.id });
  };

  const closeDetailPanel = () => {
    setDetailDealId(null);
    updateParams({ deal: null });
  };

  const openCreateModal = () => {
    setEditingDeal(null);
    setFormErrors({});
    setModalMode("create");
  };

  const openEditModal = (deal: DealListItem) => {
    setEditingDeal(deal);
    setFormErrors({});
    setModalMode("edit");
  };

  const applySavedView = (view: (typeof savedViews)[number]) => {
    updateParams({
      page: "1",
      search: view.filters.search ?? null,
      progress: view.filters.progress ?? null,
      status: view.filters.status ?? null,
      sort: view.sort.field,
      order: view.sort.order,
    });
  };

  const saveCurrentView = async () => {
    const name = window.prompt("Name for this saved view:");
    if (!name?.trim()) return;
    const response = await fetch("/api/saved-views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: name.trim(),
        entityType: "deals",
        filters: {
          search: filters.search,
          progress: filters.progress,
          status: filters.status,
        },
        sort: { field: filters.sort, order: filters.order },
      }),
    });
    if (response.ok) {
      const json = await response.json();
      setSavedViews((current) => [...current, json.data]);
      setMessage(`Saved view "${name}".`);
    }
  };

  const deleteSavedView = async (id: string) => {
    await fetch(`/api/saved-views/${id}`, { method: "DELETE" });
    setSavedViews((current) => current.filter((v) => v.id !== id));
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (event.key === "?" || (event.shiftKey && event.key === "/")) {
        event.preventDefault();
        setShortcutHelpOpen(true);
      }
      if (event.key === "Escape") {
        setModalMode(null);
        closeDetailPanel();
        setShortcutHelpOpen(false);
      }
      if (event.key === "n" || event.key === "N") {
        event.preventDefault();
        openCreateModal();
      }
      if ((event.key === "e" || event.key === "E") && selectedIds.length === 1) {
        const deal = data.data.find((d) => d.id === selectedIds[0]);
        if (deal) openEditModal(deal);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const closeModal = () => {
    setModalMode(null);
    setEditingDeal(null);
    setFormErrors({});
  };

  const handleSubmit = async (form: DealInput) => {
    setIsSubmitting(true);
    setFormErrors({});
    setMessage(null);

    try {
      const response = await fetch(
        modalMode === "edit" && editingDeal
          ? `/api/deals/${editingDeal.id}`
          : "/api/deals",
        {
          method: modalMode === "edit" ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        },
      );

      const json = await response.json();

      if (!response.ok) {
        setFormErrors(json.errors ?? { general: json.error ?? "Save failed" });
        return;
      }

      closeModal();
      if (detailDealId === editingDeal?.id) {
        setDetailRefreshKey((key) => key + 1);
      }
      setMessage(
        modalMode === "edit" ? "Deal updated successfully." : "Deal created successfully.",
      );
      await fetchDeals();
    } catch (error) {
      console.error(error);
      setFormErrors({ general: "Unable to save deal." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (deal: DealListItem) => {
    if (!window.confirm(`Delete deal for ${deal.companyName}?`)) return;

    const response = await fetch(`/api/deals/${deal.id}`, { method: "DELETE" });
    if (!response.ok) {
      setMessage("Failed to delete deal.");
      return;
    }

    if (detailDealId === deal.id) closeDetailPanel();
    setMessage("Deal deleted.");
    await fetchDeals();
  };

  const handleDeleteFromPanel = async (deal: DealListItem) => {
    await handleDelete(deal);
  };

  const handleInlineProgress = async (deal: DealListItem, progress: DealProgress) => {
    const response = await fetch(`/api/deals/${deal.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ progress }),
    });

    const json = await response.json();
    if (!response.ok) {
      setMessage(json.error ?? "Failed to update progress.");
      if (json.errors) openEditModal(deal);
      return;
    }

    await fetchDeals();
  };

  const handleBulkProgress = async (progress: DealProgress) => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Update progress for ${selectedIds.length} selected deal(s)?`)) {
      return;
    }

    const response = await fetch("/api/deals", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: selectedIds, progress }),
    });

    if (!response.ok) {
      setMessage("Bulk update failed.");
      return;
    }

    setMessage("Selected deals updated.");
    await fetchDeals();
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === data.data.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(data.data.map((deal) => deal.id));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id],
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-text-primary)]">
            Deals
          </h1>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Track pipeline progress, totals, and delivery timelines.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[var(--color-border-subtle)] bg-white p-1">
            <button
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                !isKanban
                  ? "bg-[var(--color-accent)] text-white"
                  : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
              }`}
              onClick={() => updateParams({ view: "table" })}
              type="button"
            >
              Table
            </button>
            <button
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                isKanban
                  ? "bg-[var(--color-accent)] text-white"
                  : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
              }`}
              onClick={() => updateParams({ view: "kanban" })}
              type="button"
            >
              Kanban
            </button>
          </div>
          <Button onClick={openCreateModal}>+ New Deal</Button>
        </div>
      </div>

      {message ? (
        <div className="rounded-lg border border-[var(--color-border-subtle)] bg-white px-4 py-3 text-sm text-[var(--color-text-primary)] shadow-[var(--shadow-md)]">
          {message}
        </div>
      ) : null}

      <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-4 shadow-[var(--shadow-md)]">
        {savedViews.length > 0 ? (
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[var(--color-text-tertiary)]">
              Saved views:
            </span>
            {savedViews.map((view) => (
              <span key={view.id} className="inline-flex items-center gap-1">
                <button
                  type="button"
                  className="rounded-md bg-[var(--color-bg-secondary)] px-2 py-1 text-xs font-medium hover:bg-[var(--color-bg-tertiary)]"
                  onClick={() => applySavedView(view)}
                >
                  {view.name}
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${view.name}`}
                  className="text-xs text-[var(--color-text-tertiary)] hover:text-[var(--color-danger)]"
                  onClick={() => void deleteSavedView(view.id)}
                >
                  ×
                </button>
              </span>
            ))}
            <Button size="sm" variant="ghost" onClick={() => void saveCurrentView()}>
              Save current
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setShortcutHelpOpen(true)}>
              Shortcuts (?)
            </Button>
          </div>
        ) : (
          <div className="mb-4 flex gap-2">
            <Button size="sm" variant="ghost" onClick={() => void saveCurrentView()}>
              Save view
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setShortcutHelpOpen(true)}>
              Shortcuts (?)
            </Button>
          </div>
        )}
        <div className="grid gap-3 md:grid-cols-4">
          <Input
            label="Search"
            placeholder="Company, PIC, brand..."
            value={filters.search}
            onChange={(event) =>
              updateParams({ search: event.target.value, page: "1" })
            }
          />
          <Select
            label="Progress"
            value={filters.progress}
            onChange={(event) =>
              updateParams({ progress: event.target.value, page: "1" })
            }
            options={[
              { value: "", label: "All progress" },
              ...DEAL_PROGRESS_OPTIONS.map((option) => ({
                value: option.value,
                label: option.label,
              })),
            ]}
          />
          <Select
            label="Status"
            value={filters.status}
            onChange={(event) =>
              updateParams({ status: event.target.value, page: "1" })
            }
            options={[
              { value: "", label: "All statuses" },
              ...DEAL_STATUS_OPTIONS.map((option) => ({
                value: option.value,
                label: option.label,
              })),
            ]}
          />
          <div className="flex items-end gap-2">
            <Button
              variant="secondary"
              className="w-full"
              onClick={() =>
                router.push(pathname)
              }
            >
              Clear filters
            </Button>
          </div>
        </div>

        {selectedIds.length > 0 ? (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--color-border-subtle)] pt-4">
            <span className="text-sm text-[var(--color-text-secondary)]">
              {selectedIds.length} selected
            </span>
            {DEAL_PROGRESS_OPTIONS.slice(0, 4).map((option) => (
              <Button
                key={option.value}
                size="sm"
                variant="secondary"
                onClick={() => handleBulkProgress(option.value)}
              >
                Mark {option.label}
              </Button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="overflow-hidden rounded-xl border border-[var(--color-border-subtle)] bg-white shadow-[var(--shadow-md)]">
        {isKanban ? (
          <div className="p-4">
            {isLoading ? (
              <p className="py-8 text-center text-sm text-[var(--color-text-secondary)]">
                Loading deals...
              </p>
            ) : data.data.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-base font-medium text-[var(--color-text-primary)]">
                  No deals found
                </p>
                <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                  Create your first deal or adjust your filters.
                </p>
                <Button className="mt-4" onClick={openCreateModal}>
                  + New Deal
                </Button>
              </div>
            ) : (
              <DealsKanban
                deals={data.data}
                onDealClick={openDetailPanel}
                onProgressChange={handleInlineProgress}
              />
            )}
          </div>
        ) : (
          <>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-secondary)] text-[11px] uppercase tracking-wide text-[var(--color-text-secondary)]">
              <tr>
                <th className="px-4 py-3">
                  <input
                    aria-label="Select all deals"
                    checked={
                      data.data.length > 0 &&
                      selectedIds.length === data.data.length
                    }
                    onChange={toggleSelectAll}
                    type="checkbox"
                  />
                </th>
                {[
                  ["companyName", EXCEL_DEAL_COLUMN_LABELS.companyName],
                  ["pic", EXCEL_DEAL_COLUMN_LABELS.pic],
                  ["contactTel", EXCEL_DEAL_COLUMN_LABELS.contactTel],
                  ["contactEmail", EXCEL_DEAL_COLUMN_LABELS.contactEmail],
                  ["location", EXCEL_DEAL_COLUMN_LABELS.location],
                  ["inquiry", EXCEL_DEAL_COLUMN_LABELS.inquiry],
                  ["brand", EXCEL_DEAL_COLUMN_LABELS.brand],
                  ["qty", EXCEL_DEAL_COLUMN_LABELS.qty],
                  ["amount", EXCEL_DEAL_COLUMN_LABELS.amount],
                  ["totalAmount", EXCEL_DEAL_COLUMN_LABELS.totalAmount],
                  ["status", EXCEL_DEAL_COLUMN_LABELS.status],
                  ["poNumber", EXCEL_DEAL_COLUMN_LABELS.poNumber],
                  ["deliveryStatus", EXCEL_DEAL_COLUMN_LABELS.deliveryStatus],
                ].map(([field, label]) => (
                  <th key={field} className="px-4 py-3 whitespace-nowrap">
                    {["qty", "amount", "totalAmount", "contactTel", "contactEmail", "location", "inquiry", "poNumber", "deliveryStatus"].includes(field) ? (
                      <span className="font-medium">{label}</span>
                    ) : (
                      <button
                        className="font-medium hover:text-[var(--color-text-primary)]"
                        onClick={() =>
                          toggleSort(field as (typeof SORTABLE_DEAL_FIELDS)[number])
                        }
                        type="button"
                      >
                        {label}
                        {sortIndicator(field)}
                      </button>
                    )}
                  </th>
                ))}
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td
                    className="px-4 py-8 text-center text-[var(--color-text-secondary)]"
                    colSpan={15}
                  >
                    Loading deals...
                  </td>
                </tr>
              ) : data.data.length === 0 ? (
                <tr>
                  <td className="px-4 py-10 text-center" colSpan={15}>
                    <p className="text-base font-medium text-[var(--color-text-primary)]">
                      No deals found
                    </p>
                    <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                      Create your first deal or adjust your filters.
                    </p>
                    <Button className="mt-4" onClick={openCreateModal}>
                      + New Deal
                    </Button>
                  </td>
                </tr>
              ) : (
                data.data.map((deal) => (
                  <tr
                    key={deal.id}
                    className="border-b border-[var(--color-border-subtle)] transition-colors hover:bg-[var(--color-bg-tertiary)]"
                  >
                    <td className="px-4 py-3">
                      <input
                        aria-label={`Select ${deal.companyName}`}
                        checked={selectedIds.includes(deal.id)}
                        onChange={() => toggleSelect(deal.id)}
                        type="checkbox"
                      />
                    </td>
                    <td className="px-4 py-3 font-medium text-[var(--color-text-primary)]">
                      <button
                        className="text-left hover:text-[var(--color-accent)]"
                        onClick={() => openDetailPanel(deal)}
                        type="button"
                      >
                        {deal.companyName}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                      {deal.pic}
                    </td>
                    <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                      {deal.contactTel ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                      {deal.contactEmail ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                      {deal.location ?? "—"}
                    </td>
                    <td className="max-w-xs truncate px-4 py-3 text-[var(--color-text-secondary)]">
                      {deal.inquiry ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                      {deal.brand || "—"}
                    </td>
                    <td className="px-4 py-3 text-right">{deal.qty}</td>
                    <td className="px-4 py-3 text-right">
                      {formatCurrency(deal.amount, deal.currency)}
                    </td>
                    <td className="px-4 py-3 text-right font-medium">
                      {formatCurrency(deal.totalAmount, deal.currency)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill kind="status" value={deal.status} />
                    </td>
                    <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                      {deal.poNumber ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          deal.deliveryStatus === "Overdue"
                            ? "text-[var(--color-danger)]"
                            : deal.deliveryStatus === "In Delivery"
                              ? "text-[var(--color-warning)]"
                              : "text-[var(--color-text-secondary)]"
                        }
                      >
                        {deal.deliveryStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openDetailPanel(deal)}
                        >
                          View
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openEditModal(deal)}
                        >
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDelete(deal)}
                        >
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

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border-subtle)] px-4 py-3 text-sm text-[var(--color-text-secondary)]">
          <span>
            Showing {(data.pagination.page - 1) * data.pagination.pageSize + 1}–
            {Math.min(
              data.pagination.page * data.pagination.pageSize,
              data.pagination.total,
            )}{" "}
            of {data.pagination.total}
          </span>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={data.pagination.page <= 1}
              onClick={() =>
                updateParams({
                  page: String(Math.max(1, data.pagination.page - 1)),
                })
              }
            >
              Previous
            </Button>
            <span>
              Page {data.pagination.page} of {data.pagination.totalPages}
            </span>
            <Button
              size="sm"
              variant="secondary"
              disabled={data.pagination.page >= data.pagination.totalPages}
              onClick={() =>
                updateParams({
                  page: String(data.pagination.page + 1),
                })
              }
            >
              Next
            </Button>
          </div>
        </div>
          </>
        )}
      </div>

      <DealDetailPanel
        dealId={detailDealId}
        open={detailDealId !== null}
        onClose={closeDetailPanel}
        onDelete={handleDeleteFromPanel}
        onEdit={(deal) => openEditModal(deal)}
        onUpdated={fetchDeals}
        refreshKey={detailRefreshKey}
      />

      <Modal
        open={modalMode !== null}
        title={modalMode === "edit" ? "Edit Deal" : "New Deal"}
        onClose={closeModal}
      >
        {formErrors.general ? (
          <p className="mb-4 text-sm text-[var(--color-danger)]">
            {formErrors.general}
          </p>
        ) : null}
        <DealForm
          initial={editingDeal}
          errors={formErrors}
          isSubmitting={isSubmitting}
          onCancel={closeModal}
          onSubmit={handleSubmit}
        />
      </Modal>

      <ShortcutHelpModal
        open={shortcutHelpOpen}
        onClose={() => setShortcutHelpOpen(false)}
      />
    </div>
  );
}
