"use client";

import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/shared/button";
import { Input } from "@/components/shared/input";
import { EXCEL_DEAL_COLUMNS } from "@/lib/deals/constants";

type NotificationSettings = {
  emailEnabled: boolean;
  emailRecipients: string;
  summaryTime: string;
  timezone: string;
};

export function SettingsPage() {
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [settings, setSettings] = useState<NotificationSettings>({
    emailEnabled: true,
    emailRecipients: "",
    summaryTime: "08:00",
    timezone: "UTC",
  });
  const [savingSettings, setSavingSettings] = useState(false);
  const [sendingReport, setSendingReport] = useState(false);

  const loadSettings = useCallback(async () => {
    const response = await fetch("/api/settings/notifications");
    if (!response.ok) return;
    const json = await response.json();
    if (json.data) setSettings(json.data);
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImporting(true);
    setMessage(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("/api/excel/import", {
        method: "POST",
        body: formData,
      });
      const json = await response.json();

      if (!response.ok) {
        setMessage(json.error ?? "Import failed");
        return;
      }

      setMessage(
        `Import complete: ${json.created} created, ${json.updated} updated${json.errors?.length ? `, ${json.errors.length} errors` : ""}.`,
      );
    } catch {
      setMessage("Import failed.");
    } finally {
      setImporting(false);
      event.target.value = "";
    }
  };

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    setMessage(null);
    const response = await fetch("/api/settings/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    const json = await response.json();
    setSavingSettings(false);
    if (!response.ok) {
      setMessage(json.error ?? "Failed to save settings");
      return;
    }
    setSettings(json.data);
    setMessage("Notification settings saved.");
  };

  const handleSendReport = async () => {
    setSendingReport(true);
    setMessage(null);
    const response = await fetch("/api/reports/email", { method: "POST" });
    const json = await response.json();
    setSendingReport(false);
    if (!response.ok) {
      setMessage(json.error ?? "Failed to send report");
      return;
    }
    setMessage(json.message ?? "Report emailed successfully.");
  };

  const handlePreviewReport = async () => {
    const response = await fetch("/api/reports/email");
    const json = await response.json();
    const preview = window.open("", "_blank");
    if (!preview) return;
    preview.document.write(json.html ?? "<p>Unable to load preview.</p>");
    preview.document.close();
  };

  const columnList = EXCEL_DEAL_COLUMNS.map((column) => column.label).join(", ");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--color-text-primary)]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Manage data import/export, email reports, and preferences.
        </p>
      </div>

      {message ? (
        <div className="rounded-lg border border-[var(--color-border-subtle)] bg-white px-4 py-3 text-sm">
          {message}
        </div>
      ) : null}

      <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-5 shadow-[var(--shadow-md)]">
        <h2 className="text-base font-semibold">Email Reports</h2>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Send the pipeline report with customer and supplier information to your inbox.
        </p>
        <div className="mt-4 space-y-4">
          <label className="flex items-center gap-2 text-sm text-[var(--color-text-primary)]">
            <input
              checked={settings.emailEnabled}
              onChange={(event) =>
                setSettings({ ...settings, emailEnabled: event.target.checked })
              }
              type="checkbox"
            />
            Enable email reports
          </label>
          <Input
            label="Recipients"
            placeholder="user@example.com, manager@example.com"
            value={settings.emailRecipients}
            onChange={(event) =>
              setSettings({ ...settings, emailRecipients: event.target.value })
            }
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Summary time"
              type="time"
              value={settings.summaryTime}
              onChange={(event) =>
                setSettings({ ...settings, summaryTime: event.target.value })
              }
            />
            <Input
              label="Timezone"
              value={settings.timezone}
              onChange={(event) =>
                setSettings({ ...settings, timezone: event.target.value })
              }
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <Button disabled={savingSettings} onClick={handleSaveSettings}>
              {savingSettings ? "Saving..." : "Save Email Settings"}
            </Button>
            <Button
              variant="secondary"
              disabled={sendingReport}
              onClick={handleSendReport}
            >
              {sendingReport ? "Sending..." : "Send Report Now"}
            </Button>
            <Button variant="ghost" onClick={handlePreviewReport}>
              Preview Report
            </Button>
          </div>
          <p className="text-xs text-[var(--color-text-tertiary)]">
            Requires <code>RESEND_API_KEY</code> and <code>EMAIL_FROM</code> in your environment.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-5 shadow-[var(--shadow-md)]">
        <h2 className="text-base font-semibold">Excel Data</h2>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Import deals from an XLSX file or export the current pipeline.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <label className="inline-flex cursor-pointer">
            <input
              accept=".xlsx,.xls,.csv"
              className="hidden"
              disabled={importing}
              onChange={handleImport}
              type="file"
            />
            <span className="inline-flex h-9 items-center rounded-lg bg-[var(--color-accent)] px-4 text-sm font-medium text-white hover:bg-[var(--color-accent-hover)]">
              {importing ? "Importing..." : "Import XLSX"}
            </span>
          </label>
          <a href="/api/excel/export">
            <Button variant="secondary">Export to XLSX</Button>
          </a>
        </div>
        <p className="mt-3 text-xs text-[var(--color-text-tertiary)]">
          Expected columns: {columnList}
        </p>
      </div>

      <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-5 shadow-[var(--shadow-md)]">
        <h2 className="text-base font-semibold">General</h2>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Currency: USD · Timezone: UTC · Date format: MMM D, YYYY
        </p>
      </div>
    </div>
  );
}
