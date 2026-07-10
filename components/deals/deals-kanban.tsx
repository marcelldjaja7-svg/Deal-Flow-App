"use client";

import type { DealProgress } from "@prisma/client";
import { useState } from "react";

import { DEAL_PROGRESS_LABELS, KANBAN_COLUMNS } from "@/lib/deals/constants";
import type { DealListItem } from "@/lib/deals/types";
import { formatCurrency } from "@/lib/format";

type DealsKanbanProps = {
  deals: DealListItem[];
  onDealClick: (deal: DealListItem) => void;
  onProgressChange: (deal: DealListItem, progress: DealProgress) => Promise<void>;
};

export function DealsKanban({
  deals,
  onDealClick,
  onProgressChange,
}: DealsKanbanProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<DealProgress | null>(null);

  const dealsByStage = KANBAN_COLUMNS.reduce(
    (acc, stage) => {
      acc[stage] = deals.filter((deal) => deal.progress === stage);
      return acc;
    },
    {} as Record<DealProgress, DealListItem[]>,
  );

  const handleDrop = async (stage: DealProgress) => {
    if (!draggingId) return;
    const deal = deals.find((item) => item.id === draggingId);
    setDraggingId(null);
    setDropTarget(null);
    if (!deal || deal.progress === stage) return;
    await onProgressChange(deal, stage);
  };

  return (
    <div className="flex gap-4 overflow-x-auto pb-2">
      {KANBAN_COLUMNS.map((stage) => (
        <div
          key={stage}
          className={`min-w-[240px] flex-1 rounded-xl border bg-[var(--color-bg-secondary)] transition-colors ${
            dropTarget === stage
              ? "border-[var(--color-accent)] bg-[rgba(0,113,227,0.05)]"
              : "border-[var(--color-border-subtle)]"
          }`}
          onDragLeave={() => setDropTarget((current) => (current === stage ? null : current))}
          onDragOver={(event) => {
            event.preventDefault();
            setDropTarget(stage);
          }}
          onDrop={(event) => {
            event.preventDefault();
            void handleDrop(stage);
          }}
        >
          <div className="border-b border-[var(--color-border-subtle)] px-3 py-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[var(--color-text-primary)]">
                {DEAL_PROGRESS_LABELS[stage]}
              </h3>
              <span className="rounded-full bg-white px-2 py-0.5 text-xs text-[var(--color-text-secondary)]">
                {dealsByStage[stage].length}
              </span>
            </div>
          </div>

          <div className="space-y-2 p-2">
            {dealsByStage[stage].length === 0 ? (
              <p className="px-2 py-6 text-center text-xs text-[var(--color-text-tertiary)]">
                Drop deals here
              </p>
            ) : (
              dealsByStage[stage].map((deal) => (
                <div
                  key={deal.id}
                  draggable
                  onDragStart={() => setDraggingId(deal.id)}
                  onDragEnd={() => {
                    setDraggingId(null);
                    setDropTarget(null);
                  }}
                  className={`cursor-grab rounded-lg border border-[var(--color-border-subtle)] bg-white p-3 shadow-[var(--shadow-sm)] active:cursor-grabbing ${
                    draggingId === deal.id ? "opacity-50" : ""
                  }`}
                >
                  <button
                    className="w-full text-left"
                    onClick={() => onDealClick(deal)}
                    type="button"
                  >
                    <p className="font-medium text-[var(--color-text-primary)]">
                      {deal.companyName}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
                      {deal.pic}
                      {deal.brand ? ` · ${deal.brand}` : ""}
                    </p>
                    <p className="mt-2 text-sm font-medium text-[var(--color-text-primary)]">
                      {formatCurrency(deal.dealTotal, deal.currency)}
                    </p>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
