"use client";

import { useState } from "react";

import { Button } from "@/components/shared/button";
import { Select } from "@/components/shared/select";

type SheetPreview = {
  name: string;
  headers: string[];
  sampleRows: Record<string, string>[];
  rowCount: number;
};

type FieldOption = { value: string; label: string };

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

type ExcelImportWizardProps = {
  onComplete: (message: string, summary: ImportSummary) => void;
  onError: (message: string) => void;
};

export function ExcelImportWizard({ onComplete, onError }: ExcelImportWizardProps) {
  const [step, setStep] = useState<"idle" | "mapping" | "importing">("idle");
  const [file, setFile] = useState<File | null>(null);
  const [sheets, setSheets] = useState<SheetPreview[]>([]);
  const [fieldOptions, setFieldOptions] = useState<FieldOption[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [activeSheet, setActiveSheet] = useState("");

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0];
    if (!selected) return;
    event.target.value = "";

    setFile(selected);
    setStep("mapping");

    const formData = new FormData();
    formData.append("file", selected);

    try {
      const response = await fetch("/api/excel/preview", {
        method: "POST",
        body: formData,
      });
      const json = await response.json();
      if (!response.ok) {
        onError(json.error ?? "Preview failed");
        setStep("idle");
        setFile(null);
        return;
      }

      setSheets(json.sheets ?? []);
      setFieldOptions(json.fieldOptions ?? []);
      const dealsSheet =
        json.sheets?.find((s: SheetPreview) =>
          s.name.toLowerCase().includes("deal"),
        ) ?? json.sheets?.[0];
      setActiveSheet(dealsSheet?.name ?? "");
      setMapping(json.suggestedMapping ?? {});
    } catch {
      onError("Preview failed.");
      setStep("idle");
      setFile(null);
    }
  };

  const handleImport = async () => {
    if (!file) return;
    setStep("importing");

    const formData = new FormData();
    formData.append("file", file);
    formData.append("mapping", JSON.stringify(mapping));

    try {
      const response = await fetch("/api/excel/import", {
        method: "POST",
        body: formData,
      });
      const json = await response.json();
      if (!response.ok) {
        onError(json.error ?? "Import failed");
        setStep("mapping");
        return;
      }

      onComplete(
        `Import complete: ${json.created} created, ${json.updated} updated across ${json.sheetsFound?.length ?? 1} sheet(s).`,
        json,
      );
      setStep("idle");
      setFile(null);
      setSheets([]);
      setMapping({});
    } catch {
      onError("Import failed.");
      setStep("mapping");
    }
  };

  const activeHeaders =
    sheets.find((s) => s.name === activeSheet)?.headers ??
    sheets[0]?.headers ??
    [];

  if (step === "idle") {
    return (
      <label className="inline-flex cursor-pointer">
        <input
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={handleFileSelect}
          type="file"
        />
        <span className="inline-flex h-9 items-center rounded-lg bg-[var(--color-accent)] px-4 text-sm font-medium text-white hover:bg-[var(--color-accent-hover)]">
          Upload with Column Mapping
        </span>
      </label>
    );
  }

  return (
    <div className="mt-4 space-y-4 rounded-lg border border-[var(--color-border-subtle)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-[var(--color-text-primary)]">
          Map columns — {file?.name}
        </p>
        <Button
          size="sm"
          type="button"
          variant="ghost"
          onClick={() => {
            setStep("idle");
            setFile(null);
          }}
        >
          Cancel
        </Button>
      </div>

      {sheets.length > 1 ? (
        <Select
          label="Deals sheet"
          value={activeSheet}
          onChange={(event) => setActiveSheet(event.target.value)}
          options={sheets.map((s) => ({ value: s.name, label: `${s.name} (${s.rowCount} rows)` }))}
        />
      ) : null}

      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-xs">
          <thead className="bg-[var(--color-bg-secondary)] text-[var(--color-text-tertiary)]">
            <tr>
              <th className="px-3 py-2">Excel column</th>
              <th className="px-3 py-2">Maps to</th>
            </tr>
          </thead>
          <tbody>
            {activeHeaders.map((header) => (
              <tr key={header} className="border-t border-[var(--color-border-subtle)]">
                <td className="px-3 py-2 font-medium">{header}</td>
                <td className="px-3 py-2">
                  <select
                    className="w-full rounded border border-[var(--color-border)] px-2 py-1 text-xs"
                    value={mapping[header] ?? ""}
                    onChange={(event) =>
                      setMapping((current) => ({
                        ...current,
                        [header]: event.target.value,
                      }))
                    }
                  >
                    <option value="">(auto-detect)</option>
                    {fieldOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex gap-3">
        <Button disabled={step === "importing"} onClick={handleImport} type="button">
          {step === "importing" ? "Importing..." : "Import Workbook"}
        </Button>
      </div>
    </div>
  );
}
