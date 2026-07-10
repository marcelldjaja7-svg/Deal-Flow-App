"use client";

import { useEffect, useState } from "react";

type NotificationLogEntry = {
  id: string;
  type: string;
  channel: string;
  status: string;
  date: string;
  errorMessage: string | null;
  createdAt: string;
};

export function NotificationLogPanel() {
  const [logs, setLogs] = useState<NotificationLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      const response = await fetch("/api/settings/notification-log");
      if (response.ok) {
        const json = await response.json();
        setLogs(json.data ?? []);
      }
      setLoading(false);
    })();
  }, []);

  if (loading) {
    return <p className="text-sm text-[var(--color-text-secondary)]">Loading log...</p>;
  }

  if (logs.length === 0) {
    return (
      <p className="text-sm text-[var(--color-text-secondary)]">
        No notification deliveries yet. Send a test report or wait for the scheduled summary.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-[var(--color-border-subtle)]">
      <table className="min-w-full text-left text-xs">
        <thead className="bg-[var(--color-bg-secondary)] text-[var(--color-text-tertiary)]">
          <tr>
            <th className="px-3 py-2">Time</th>
            <th className="px-3 py-2">Type</th>
            <th className="px-3 py-2">Channel</th>
            <th className="px-3 py-2">Status</th>
            <th className="px-3 py-2">Error</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((log) => (
            <tr key={log.id} className="border-t border-[var(--color-border-subtle)]">
              <td className="px-3 py-2 whitespace-nowrap">
                {new Date(log.createdAt).toLocaleString()}
              </td>
              <td className="px-3 py-2">{log.type}</td>
              <td className="px-3 py-2">{log.channel}</td>
              <td
                className={
                  log.status === "success"
                    ? "px-3 py-2 text-[var(--color-success)]"
                    : "px-3 py-2 text-[var(--color-danger)]"
                }
              >
                {log.status}
              </td>
              <td className="max-w-xs truncate px-3 py-2 text-[var(--color-text-tertiary)]">
                {log.errorMessage ?? "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
