import prisma from "@/lib/prisma";
import {
  extractDriveItemId,
  getValidAccessToken,
  readExcelRange,
  storeTokens,
} from "@/lib/excel/microsoft-graph";
import { getRowValue, mapProgress, mapDealStatus, parseDate } from "@/lib/excel/import-helpers";

export type SyncConflict = {
  excelRowId: string;
  companyName: string;
  fields: {
    field: string;
    excelValue: string;
    appValue: string;
  }[];
};

const FIELD_LABELS: Record<string, string> = {
  companyName: "Company Name",
  pic: "PIC",
  contactTel: "Contact Tel",
  contactEmail: "Contact Email",
  location: "Project Location",
  inquiry: "Inquiry",
  brand: "Brand",
  progress: "Progress",
};

function matrixToDealRows(matrix: (string | number | null)[][]) {
  if (matrix.length < 2) return [];
  const headers = matrix[0].map((cell) => String(cell ?? "").trim());
  const rows: { excelRowId: string; data: Record<string, string> }[] = [];

  for (let i = 1; i < matrix.length; i++) {
    const record: Record<string, string> = {};
    headers.forEach((header, col) => {
      if (header) record[header] = String(matrix[i][col] ?? "").trim();
    });
    const companyName = getRowValue(record, ["Company Name", "Company"]);
    const pic = getRowValue(record, ["PIC"]);
    if (!companyName || !pic) continue;
    rows.push({
      excelRowId: `excel-row-${i + 1}`,
      data: record,
    });
  }

  return rows;
}

function rowToDealFields(row: Record<string, string>) {
  return {
    companyName: getRowValue(row, ["Company Name", "Company"]),
    pic: getRowValue(row, ["PIC"]),
    contactTel: getRowValue(row, ["Contact Tel"]) || null,
    contactEmail: getRowValue(row, ["Contact Email"]) || null,
    location: getRowValue(row, ["Project Location", "Location"]) || null,
    inquiry: getRowValue(row, ["Inquiry"]) || null,
    brand: getRowValue(row, ["Brand"]) || null,
    progress: mapProgress(getRowValue(row, ["Progress", "Deal Status"]) || "inquiry"),
    status: mapDealStatus(getRowValue(row, ["Status"]) || "open"),
    poNumber: getRowValue(row, ["PO Number"]) || null,
    deliveryStart: parseDate(getRowValue(row, ["Delivery Start"])),
    deliveryEnd: parseDate(getRowValue(row, ["Delivery End"])),
  };
}

export async function getExcelConnectionStatus() {
  const connection = await prisma.excelConnection.findFirst({
    orderBy: { createdAt: "desc" },
  });

  if (!connection) {
    return { connected: false as const };
  }

  const recentLogs = await prisma.syncLog.findMany({
    where: { direction: { in: ["sync_from_excel", "sync_to_excel"] } },
    orderBy: { startedAt: "desc" },
    take: 5,
  });

  return {
    connected: Boolean(connection.accessTokenEncrypted),
    provider: connection.provider,
    workbookUrl: connection.workbookUrl,
    worksheetName: connection.worksheetName,
    lastSyncAt: connection.lastSyncAt?.toISOString() ?? null,
    recentLogs,
  };
}

export async function saveExcelConnection(input: {
  workbookUrl: string;
  worksheetName?: string;
}) {
  const itemId = extractDriveItemId(input.workbookUrl);
  const existing = await prisma.excelConnection.findFirst();

  if (existing) {
    return prisma.excelConnection.update({
      where: { id: existing.id },
      data: {
        workbookUrl: input.workbookUrl,
        worksheetName: input.worksheetName ?? existing.worksheetName,
        provider: "microsoft",
      },
    });
  }

  return prisma.excelConnection.create({
    data: {
      provider: "microsoft",
      workbookUrl: input.workbookUrl,
      worksheetName: input.worksheetName ?? "Deals",
      columnMapping: { driveItemId: itemId },
    },
  });
}

export async function applyMicrosoftTokens(code: string) {
  const { exchangeMicrosoftCode } = await import("@/lib/excel/microsoft-graph");
  const tokens = await exchangeMicrosoftCode(code);
  const stored = storeTokens(tokens);

  const connection = await prisma.excelConnection.findFirst();
  if (!connection) {
    throw new Error("Save workbook URL before completing Microsoft sign-in.");
  }

  return prisma.excelConnection.update({
    where: { id: connection.id },
    data: stored,
  });
}

export async function syncExcelFromCloud(options?: {
  resolutions?: { excelRowId: string; use: "excel" | "app" }[];
}) {
  const connection = await prisma.excelConnection.findFirst();
  if (!connection?.workbookUrl) {
    throw new Error("No Excel workbook configured.");
  }

  const mapping = (connection.columnMapping ?? {}) as { driveItemId?: string };
  const itemId = mapping.driveItemId ?? extractDriveItemId(connection.workbookUrl);
  const accessToken = await getValidAccessToken(connection);

  const matrix = await readExcelRange(
    accessToken,
    itemId,
    connection.worksheetName,
  );
  const excelRows = matrixToDealRows(matrix);

  const conflicts: SyncConflict[] = [];
  let imported = 0;
  let skipped = 0;
  const lastSyncAt = connection.lastSyncAt;

  for (const excelRow of excelRows) {
    const fields = rowToDealFields(excelRow.data);
    const existing = await prisma.deal.findFirst({
      where: { excelRowId: excelRow.excelRowId },
    });

    if (!existing) {
      await prisma.deal.create({
        data: {
          ...fields,
          excelRowId: excelRow.excelRowId,
          activities: { create: [{ actionType: "created", actor: "excel_sync" }] },
          stageHistory: {
            create: [{ stage: fields.progress, enteredAt: new Date() }],
          },
        },
      });
      imported++;
      continue;
    }

    const resolution = options?.resolutions?.find(
      (r) => r.excelRowId === excelRow.excelRowId,
    );

    const fieldDiffs: SyncConflict["fields"] = [];
    const compare: (keyof typeof fields)[] = [
      "companyName",
      "pic",
      "contactTel",
      "contactEmail",
      "location",
      "inquiry",
      "brand",
    ];

    for (const key of compare) {
      const appVal = String(existing[key] ?? "");
      const excelVal = String(fields[key] ?? "");
      if (appVal !== excelVal && appVal && excelVal) {
        fieldDiffs.push({
          field: key,
          excelValue: excelVal,
          appValue: appVal,
        });
      }
    }

    const excelNewer = lastSyncAt && existing.updatedAt < lastSyncAt;
    const appNewer = lastSyncAt && existing.updatedAt > lastSyncAt;

    if (fieldDiffs.length > 0 && excelNewer && appNewer && !resolution) {
      conflicts.push({
        excelRowId: excelRow.excelRowId,
        companyName: fields.companyName,
        fields: fieldDiffs.map((f) => ({
          ...f,
          field: FIELD_LABELS[f.field] ?? f.field,
        })),
      });
      continue;
    }

    if (resolution?.use === "app" || (!resolution && appNewer)) {
      skipped++;
      continue;
    }

    await prisma.deal.update({
      where: { id: existing.id },
      data: fields,
    });
    imported++;
  }

  await prisma.excelConnection.update({
    where: { id: connection.id },
    data: { lastSyncAt: new Date() },
  });

  await prisma.syncLog.create({
    data: {
      direction: "sync_from_excel",
      status: conflicts.length > 0 ? "partial" : "success",
      rowsAffected: imported,
      conflictsCount: conflicts.length,
      completedAt: new Date(),
    },
  });

  return {
    imported,
    skipped,
    conflicts,
    status: conflicts.length > 0 ? ("conflicts" as const) : ("success" as const),
  };
}
