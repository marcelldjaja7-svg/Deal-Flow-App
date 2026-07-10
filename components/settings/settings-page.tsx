"use client";

import { useState } from "react";

import { Button } from "@/components/shared/button";

export function SettingsPage() {
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--color-text-primary)]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Manage data import/export and preferences.
        </p>
      </div>

      {message ? (
        <div className="rounded-lg border border-[var(--color-border-subtle)] bg-white px-4 py-3 text-sm">
          {message}
        </div>
      ) : null}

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
          Expected columns: Company Name, PIC, Contact Tel, Contact Email, Location,
          Inquiry, Brand, Progress
        </p>
      </div>

      <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-5 shadow-[var(--shadow-md)]">
        <h2 className="text-base font-semibold">General</h2>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Currency: USD · Timezone: UTC · Date format: MMM D, YYYY
        </p>
        <p className="mt-2 text-xs text-[var(--color-text-tertiary)]">
          Additional settings coming in v1.1
        </p>
      </div>
    </div>
  );
}
