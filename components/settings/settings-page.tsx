"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

import { ExcelCloudPanel } from "@/components/settings/excel-cloud-panel";
import { ExcelImportWizard } from "@/components/settings/excel-import-wizard";
import { NotificationLogPanel } from "@/components/settings/notification-log-panel";
import { Button } from "@/components/shared/button";
import { Input } from "@/components/shared/input";

type NotificationSettings = {
  emailEnabled: boolean;
  emailRecipients: string;
  whatsappEnabled: boolean;
  whatsappNumber: string;
  summaryTime: string;
  timezone: string;
};

type ImportSummary = {
  created: number;
  updated: number;
  sheetsFound: string[];
  deals: { created: number; updated: number };
  lineItems: { created: number; updated: number };
  customers: { created: number; updated: number };
  suppliers: { created: number; updated: number };
  supplierPipeline: { created: number; updated: number };
  backlog: { created: number; updated: number };
  deliveries: { created: number; updated: number };
  products: { created: number; updated: number };
  errors?: { row: number; sheet: string; message: string }[];
};

const IMPORT_SHEETS = [
  "Deals",
  "Line Items",
  "Customers",
  "Suppliers",
  "Supplier Pipeline",
  "Backlog",
  "Deliveries",
  "Products",
];

export function SettingsPage() {
  const searchParams = useSearchParams();
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [importSummary, setImportSummary] = useState<ImportSummary | null>(null);
  const [settings, setSettings] = useState<NotificationSettings>({
    emailEnabled: true,
    emailRecipients: "",
    whatsappEnabled: false,
    whatsappNumber: "",
    summaryTime: "08:00",
    timezone: "UTC",
  });
  const [savingSettings, setSavingSettings] = useState(false);
  const [sendingReport, setSendingReport] = useState(false);
  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);

  const loadSettings = useCallback(async () => {
    const response = await fetch("/api/settings/notifications");
    if (!response.ok) return;
    const json = await response.json();
    if (json.data) setSettings(json.data);
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  useEffect(() => {
    const excelConnected = searchParams.get("excel_connected");
    const excelError = searchParams.get("excel_error");
    if (excelConnected) {
      setMessage("Microsoft account connected. You can sync your workbook now.");
    } else if (excelError) {
      setMessage(`Excel connection failed: ${excelError}`);
    }
  }, [searchParams]);

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImporting(true);
    setMessage(null);
    setImportSummary(null);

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

      setImportSummary(json);
      setMessage(
        `Import complete: ${json.created} created, ${json.updated} updated across ${json.sheetsFound?.length ?? 1} sheet(s).`,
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

  const handleSendWhatsApp = async () => {
    setSendingWhatsApp(true);
    setMessage(null);
    const response = await fetch("/api/reports/whatsapp", { method: "POST" });
    const json = await response.json();
    setSendingWhatsApp(false);
    if (!response.ok) {
      setMessage(json.error ?? "Failed to send WhatsApp summary");
      return;
    }
    setMessage(json.message ?? "WhatsApp summary sent.");
  };

  const handlePreviewWhatsApp = async () => {
    const response = await fetch("/api/reports/whatsapp");
    const json = await response.json();
    window.alert(json.message ?? "Unable to load preview.");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[var(--color-text-primary)] md:text-2xl">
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
            Scheduled delivery uses <code>POST /api/cron/daily-summary</code> with{" "}
            <code>CRON_SECRET</code>.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-5 shadow-[var(--shadow-md)]">
        <h2 className="text-base font-semibold">Notification Log</h2>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Recent email and scheduled summary deliveries.
        </p>
        <div className="mt-4">
          <NotificationLogPanel />
        </div>
      </div>

      <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-5 shadow-[var(--shadow-md)]">
        <h2 className="text-base font-semibold">WhatsApp Summary</h2>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Send a plain-text pipeline summary via Twilio WhatsApp.
        </p>
        <div className="mt-4 space-y-4">
          <label className="flex items-center gap-2 text-sm">
            <input
              checked={settings.whatsappEnabled}
              onChange={(event) =>
                setSettings({ ...settings, whatsappEnabled: event.target.checked })
              }
              type="checkbox"
            />
            Enable WhatsApp summaries
          </label>
          <Input
            label="WhatsApp number (E.164)"
            placeholder="+6591234567"
            value={settings.whatsappNumber}
            onChange={(event) =>
              setSettings({ ...settings, whatsappNumber: event.target.value })
            }
          />
          <div className="flex flex-wrap gap-3">
            <Button
              variant="secondary"
              disabled={sendingWhatsApp}
              onClick={handleSendWhatsApp}
            >
              {sendingWhatsApp ? "Sending..." : "Send Test Summary"}
            </Button>
            <Button variant="ghost" onClick={handlePreviewWhatsApp}>
              Preview Message
            </Button>
          </div>
          <p className="text-xs text-[var(--color-text-tertiary)]">
            Requires <code>TWILIO_ACCOUNT_SID</code>, <code>TWILIO_AUTH_TOKEN</code>, and{" "}
            <code>TWILIO_WHATSAPP_FROM</code> in your environment.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-5 shadow-[var(--shadow-md)]">
        <h2 className="text-base font-semibold">Cloud Excel Sync</h2>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Connect a OneDrive or SharePoint workbook for two-way sync with conflict resolution.
        </p>
        <div className="mt-4">
          <ExcelCloudPanel onMessage={setMessage} />
        </div>
      </div>

      <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-5 shadow-[var(--shadow-md)]">
        <h2 className="text-base font-semibold">Excel Import / Export</h2>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Upload a workbook with one or more sheets to import deals, customers, suppliers,
          pipeline, backlog, deliveries, line items, and products. Single-sheet files are
          treated as Deals.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <ExcelImportWizard
            onComplete={(msg, summary) => {
              setMessage(msg);
              setImportSummary(summary);
            }}
            onError={setMessage}
          />
          <label className="inline-flex cursor-pointer">
            <input
              accept=".xlsx,.xls,.csv"
              className="hidden"
              disabled={importing}
              onChange={handleImport}
              type="file"
            />
            <span className="inline-flex h-9 items-center rounded-lg border border-[var(--color-border)] bg-white px-4 text-sm font-medium hover:bg-[var(--color-bg-secondary)]">
              {importing ? "Importing..." : "Quick Upload (auto-map)"}
            </span>
          </label>
          <a href="/api/excel/export">
            <Button variant="secondary">Export Full Workbook</Button>
          </a>
        </div>

        <div className="mt-4">
          <p className="text-xs font-medium text-[var(--color-text-secondary)]">
            Supported sheet names
          </p>
          <p className="mt-1 text-xs text-[var(--color-text-tertiary)]">
            {IMPORT_SHEETS.join(" · ")}
          </p>
        </div>

        {importSummary ? (
          <div className="mt-4 overflow-x-auto rounded-lg border border-[var(--color-border-subtle)]">
            <table className="min-w-full text-left text-xs">
              <thead className="bg-[var(--color-bg-secondary)] text-[var(--color-text-tertiary)]">
                <tr>
                  <th className="px-3 py-2">Sheet</th>
                  <th className="px-3 py-2">Created</th>
                  <th className="px-3 py-2">Updated</th>
                </tr>
              </thead>
              <tbody>
                {(
                  [
                    ["Deals", importSummary.deals],
                    ["Line Items", importSummary.lineItems],
                    ["Customers", importSummary.customers],
                    ["Suppliers", importSummary.suppliers],
                    ["Supplier Pipeline", importSummary.supplierPipeline],
                    ["Backlog", importSummary.backlog],
                    ["Deliveries", importSummary.deliveries],
                    ["Products", importSummary.products],
                  ] as const
                ).map(([label, stats]) =>
                  stats.created > 0 || stats.updated > 0 ? (
                    <tr key={label} className="border-t border-[var(--color-border-subtle)]">
                      <td className="px-3 py-2">{label}</td>
                      <td className="px-3 py-2">{stats.created}</td>
                      <td className="px-3 py-2">{stats.updated}</td>
                    </tr>
                  ) : null,
                )}
              </tbody>
            </table>
            {importSummary.errors?.length ? (
              <p className="border-t border-[var(--color-border-subtle)] px-3 py-2 text-xs text-[var(--color-danger)]">
                {importSummary.errors.length} row error(s). Check sheet and column names.
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-5 shadow-[var(--shadow-md)]">
        <h2 className="text-base font-semibold">Local & Mobile Access</h2>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Run <code>npm run dev</code> on your laptop, then open the app from your phone on the
          same Wi‑Fi network using your computer&apos;s IP address.
        </p>
        <p className="mt-2 text-xs text-[var(--color-text-tertiary)]">
          Example: <code>http://192.168.1.10:3000</code> — set <code>APP_URL</code> to this
          address for email report links.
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
