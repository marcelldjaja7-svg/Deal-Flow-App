import * as XLSX from "xlsx";

import { DEFAULT_COLUMN_MAP } from "@/lib/excel/service";

export type SheetPreview = {
  name: string;
  headers: string[];
  sampleRows: Record<string, string>[];
  rowCount: number;
};

export function previewWorkbook(buffer: Buffer): SheetPreview[] {
  const workbook = XLSX.read(buffer, { type: "buffer" });

  return workbook.SheetNames.map((name) => {
    const sheet = workbook.Sheets[name];
    const matrix = XLSX.utils.sheet_to_json<(string | number | null)[]>(sheet, {
      header: 1,
      defval: "",
    });
    const headerRow = (matrix[0] ?? []).map((cell) => String(cell).trim());
    const dataRows = matrix.slice(1, 6);

    const sampleRows = dataRows.map((row) => {
      const record: Record<string, string> = {};
      headerRow.forEach((header, index) => {
        if (header) record[header] = String(row[index] ?? "").trim();
      });
      return record;
    });

    return {
      name,
      headers: headerRow.filter(Boolean),
      sampleRows,
      rowCount: Math.max(0, matrix.length - 1),
    };
  });
}

export const DEFAULT_DEAL_FIELD_OPTIONS = [
  { value: "companyName", label: "Company Name" },
  { value: "pic", label: "PIC" },
  { value: "contactTel", label: "Contact Tel" },
  { value: "contactEmail", label: "Contact Email" },
  { value: "location", label: "Project Location" },
  { value: "inquiry", label: "Inquiry" },
  { value: "brand", label: "Brand" },
  { value: "progress", label: "Progress" },
  { value: "status", label: "Status" },
  { value: "poNumber", label: "PO Number" },
  { value: "skip", label: "(Skip column)" },
];

export function buildDefaultMapping(headers: string[]): Record<string, string> {
  const mapping: Record<string, string> = {};
  const inverted = Object.fromEntries(
    Object.entries(DEFAULT_COLUMN_MAP).map(([header, field]) => [header.toLowerCase(), field]),
  );

  for (const header of headers) {
    const field = inverted[header.toLowerCase()];
    if (field) mapping[header] = field;
  }

  return mapping;
}

export function mapRowWithMapping(
  row: Record<string, string>,
  mapping: Record<string, string>,
): Record<string, string> {
  const mapped: Record<string, string> = {};
  for (const [header, field] of Object.entries(mapping)) {
    if (field === "skip" || !field) continue;
    const value = row[header]?.trim();
    if (value) mapped[field] = value;
  }
  return mapped;
}
