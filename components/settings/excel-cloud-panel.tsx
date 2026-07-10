"use client";

import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/shared/button";
import { Input } from "@/components/shared/input";
import { Modal } from "@/components/shared/modal";

type SyncConflict = {
  excelRowId: string;
  companyName: string;
  fields: { field: string; excelValue: string; appValue: string }[];
};

type ConnectionStatus = {
  connected: boolean;
  provider?: string;
  workbookUrl?: string;
  worksheetName?: string;
  lastSyncAt?: string | null;
  recentLogs?: {
    id: string;
    direction: string;
    status: string;
    rowsAffected: number | null;
    startedAt: string;
  }[];
};

type ExcelCloudPanelProps = {
  onMessage: (message: string) => void;
};

export function ExcelCloudPanel({ onMessage }: ExcelCloudPanelProps) {
  const [status, setStatus] = useState<ConnectionStatus | null>(null);
  const [workbookUrl, setWorkbookUrl] = useState("");
  const [worksheetName, setWorksheetName] = useState("Deals");
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [conflicts, setConflicts] = useState<SyncConflict[]>([]);
  const [resolutions, setResolutions] = useState<
    Record<string, "excel" | "app">
  >({});

  const loadStatus = useCallback(async () => {
    const response = await fetch("/api/excel/connection");
    if (!response.ok) return;
    const json = (await response.json()) as ConnectionStatus;
    setStatus(json);
    if (json.workbookUrl) setWorkbookUrl(json.workbookUrl);
    if (json.worksheetName) setWorksheetName(json.worksheetName);
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const handleSave = async () => {
    setSaving(true);
    const response = await fetch("/api/excel/connection", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workbookUrl, worksheetName }),
    });
    const json = await response.json();
    setSaving(false);

    if (!response.ok) {
      onMessage(json.error ?? "Failed to save workbook");
      return;
    }

    onMessage(json.message ?? "Workbook saved.");
    if (json.authUrl) {
      window.location.href = json.authUrl;
      return;
    }
    await loadStatus();
  };

  const runSync = async (syncResolutions?: { excelRowId: string; use: "excel" | "app" }[]) => {
    setSyncing(true);
    const response = await fetch("/api/excel/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resolutions: syncResolutions }),
    });
    const json = await response.json();
    setSyncing(false);

    if (!response.ok) {
      onMessage(json.error ?? "Sync failed");
      return;
    }

    if (json.conflicts?.length > 0) {
      setConflicts(json.conflicts);
      const defaults: Record<string, "excel" | "app"> = {};
      for (const conflict of json.conflicts as SyncConflict[]) {
        defaults[conflict.excelRowId] = "excel";
      }
      setResolutions(defaults);
      onMessage(`${json.conflicts.length} conflict(s) need resolution.`);
      return;
    }

    setConflicts([]);
    onMessage(`Sync complete: ${json.imported} row(s) updated.`);
    await loadStatus();
  };

  const handleResolveConflicts = async () => {
    const payload = Object.entries(resolutions).map(([excelRowId, use]) => ({
      excelRowId,
      use,
    }));
    await runSync(payload);
  };

  return (
    <div className="space-y-4">
      <Input
        label="OneDrive / SharePoint workbook URL"
        placeholder="https://...sharepoint.com/.../file.xlsx"
        value={workbookUrl}
        onChange={(event) => setWorkbookUrl(event.target.value)}
      />
      <Input
        label="Worksheet name"
        value={worksheetName}
        onChange={(event) => setWorksheetName(event.target.value)}
      />

      <div className="flex flex-wrap items-center gap-3">
        <Button disabled={saving} onClick={handleSave} type="button">
          {saving ? "Saving..." : status?.connected ? "Update Connection" : "Connect Workbook"}
        </Button>
        <Button
          disabled={syncing || !status?.workbookUrl}
          onClick={() => runSync()}
          type="button"
          variant="secondary"
        >
          {syncing ? "Syncing..." : "Sync Now"}
        </Button>
        {status?.workbookUrl ? (
          <a
            className="text-sm text-[var(--color-accent)] hover:underline"
            href={status.workbookUrl}
            rel="noreferrer"
            target="_blank"
          >
            Open in Excel
          </a>
        ) : null}
      </div>

      {status ? (
        <p className="text-xs text-[var(--color-text-tertiary)]">
          {status.connected ? "Microsoft account connected" : "Not signed in to Microsoft"} · Last
          sync: {status.lastSyncAt ? new Date(status.lastSyncAt).toLocaleString() : "never"}
        </p>
      ) : null}

      {status?.recentLogs?.length ? (
        <div className="overflow-x-auto rounded-lg border border-[var(--color-border-subtle)]">
          <table className="min-w-full text-left text-xs">
            <thead className="bg-[var(--color-bg-secondary)]">
              <tr>
                <th className="px-3 py-2">Time</th>
                <th className="px-3 py-2">Direction</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Rows</th>
              </tr>
            </thead>
            <tbody>
              {status.recentLogs.map((log) => (
                <tr key={log.id} className="border-t border-[var(--color-border-subtle)]">
                  <td className="px-3 py-2">
                    {new Date(log.startedAt).toLocaleString()}
                  </td>
                  <td className="px-3 py-2">{log.direction}</td>
                  <td className="px-3 py-2">{log.status}</td>
                  <td className="px-3 py-2">{log.rowsAffected ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <p className="text-xs text-[var(--color-text-tertiary)]">
        Requires Microsoft OAuth env vars. Schedule sync via{" "}
        <code>POST /api/cron/excel-sync</code> with <code>CRON_SECRET</code>.
      </p>

      <Modal
        open={conflicts.length > 0}
        title="Resolve sync conflicts"
        onClose={() => setConflicts([])}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConflicts([])} type="button">
              Cancel
            </Button>
            <Button onClick={handleResolveConflicts} type="button">
              Apply resolutions
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {conflicts.map((conflict) => (
            <div
              key={conflict.excelRowId}
              className="rounded-lg border border-[var(--color-border-subtle)] p-3 text-sm"
            >
              <p className="font-medium">{conflict.companyName}</p>
              <ul className="mt-2 space-y-1 text-xs text-[var(--color-text-secondary)]">
                {conflict.fields.map((field) => (
                  <li key={field.field}>
                    {field.field}: app &quot;{field.appValue}&quot; vs excel &quot;
                    {field.excelValue}&quot;
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex gap-3 text-xs">
                <label className="flex items-center gap-1">
                  <input
                    checked={resolutions[conflict.excelRowId] === "excel"}
                    name={conflict.excelRowId}
                    onChange={() =>
                      setResolutions((current) => ({
                        ...current,
                        [conflict.excelRowId]: "excel",
                      }))
                    }
                    type="radio"
                  />
                  Use Excel
                </label>
                <label className="flex items-center gap-1">
                  <input
                    checked={resolutions[conflict.excelRowId] === "app"}
                    name={conflict.excelRowId}
                    onChange={() =>
                      setResolutions((current) => ({
                        ...current,
                        [conflict.excelRowId]: "app",
                      }))
                    }
                    type="radio"
                  />
                  Keep app
                </label>
              </div>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
