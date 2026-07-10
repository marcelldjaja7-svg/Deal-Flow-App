"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/shared/button";
import { formatCurrency, formatDate } from "@/lib/format";

type BacklogItem = {
  id: string;
  dealId: string;
  reason: string;
  priority: string;
  notes: string | null;
  followUpDate: string | null;
  daysInBacklog: number;
  deal: {
    id: string;
    companyName: string;
    pic: string;
    brand: string | null;
    progress: string;
    dealTotal: number;
    currency: string;
  };
};

export function BacklogPage() {
  const [items, setItems] = useState<BacklogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    const response = await fetch("/api/backlog");
    const json = await response.json();
    setItems(json.data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void fetchItems();
  }, [fetchItems]);

  const handlePromote = async (id: string) => {
    const response = await fetch(`/api/backlog/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "promote" }),
    });
    if (response.ok) {
      setMessage("Deal promoted to active pipeline.");
      await fetchItems();
    }
  };

  const handleRemove = async (id: string) => {
    if (!window.confirm("Remove from backlog?")) return;
    const response = await fetch(`/api/backlog/${id}`, { method: "DELETE" });
    if (response.ok) {
      setMessage("Removed from backlog.");
      await fetchItems();
    }
  };

  const priorityColor = (priority: string) => {
    if (priority === "critical") return "text-[var(--color-danger)]";
    if (priority === "high") return "text-[var(--color-warning)]";
    return "text-[var(--color-text-secondary)]";
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--color-text-primary)]">
          Backlog
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Blocked or deprioritized deals waiting for follow-up.
        </p>
      </div>

      {message ? (
        <div className="rounded-lg border border-[var(--color-border-subtle)] bg-white px-4 py-3 text-sm">
          {message}
        </div>
      ) : null}

      <div className="overflow-hidden surface">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-secondary)] text-[11px] uppercase text-[var(--color-text-secondary)]">
            <tr>
              <th className="px-4 py-3">Deal</th>
              <th className="px-4 py-3">Reason</th>
              <th className="px-4 py-3">Priority</th>
              <th className="px-4 py-3">Follow-up</th>
              <th className="px-4 py-3">Days</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-[var(--color-text-secondary)]">
                  Loading...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center">
                  <p className="font-medium">No backlog items</p>
                  <p className="mt-1 text-[var(--color-text-secondary)]">
                    Move blocked deals to backlog from the deal detail panel.
                  </p>
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr
                  key={item.id}
                  className="border-b border-[var(--color-border-subtle)] hover:bg-[var(--color-bg-tertiary)]"
                >
                  <td className="px-4 py-3">
                    <Link
                      href={`/deals?deal=${item.dealId}`}
                      className="font-medium hover:text-[var(--color-accent)]"
                    >
                      {item.deal.companyName}
                    </Link>
                    <p className="text-xs text-[var(--color-text-secondary)]">
                      {formatCurrency(item.deal.dealTotal, item.deal.currency)}
                    </p>
                  </td>
                  <td className="px-4 py-3 capitalize text-[var(--color-text-secondary)]">
                    {item.reason.replace(/_/g, " ")}
                    {item.reason === "waiting_quote" ? (
                      <p className="mt-1 text-[11px] text-[var(--color-text-tertiary)]">
                        Promote when supplier quotes arrive.
                      </p>
                    ) : null}
                  </td>
                  <td className={`px-4 py-3 capitalize font-medium ${priorityColor(item.priority)}`}>
                    {item.priority}
                  </td>
                  <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                    {formatDate(item.followUpDate)}
                  </td>
                  <td className="px-4 py-3">{item.daysInBacklog}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <Button size="sm" variant="secondary" onClick={() => handlePromote(item.id)}>
                        Promote
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => handleRemove(item.id)}>
                        Remove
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
  );
}
