import * as XLSX from "xlsx";

import prisma from "@/lib/prisma";
import { DEAL_STATUS_LABELS } from "@/lib/deals/constants";
import { serializeDeal } from "@/lib/deals/serialize";

const DEFAULT_COLUMN_MAP: Record<string, string> = {
  "Company Name": "companyName",
  PIC: "pic",
  "Contact Tel": "contactTel",
  "Contact Email": "contactEmail",
  Location: "location",
  "Project Location": "location",
  Inquiry: "inquiry",
  Brand: "brand",
  Progress: "progress",
};

const PROGRESS_MAP: Record<string, string> = {
  inquiry: "inquiry",
  new: "inquiry",
  lead: "inquiry",
  quoting: "quoting",
  quote: "quoting",
  negotiation: "negotiation",
  negotiating: "negotiation",
  "order received": "order_received",
  order: "order_received",
  won: "won",
  "in delivery": "in_delivery",
  delivering: "in_delivery",
  completed: "completed",
  done: "completed",
  lost: "lost",
  cancelled: "lost",
};

function getRowValue(row: Record<string, string>, keys: string[]) {
  for (const key of keys) {
    const value = row[key]?.trim();
    if (value) return value;
  }
  return "";
}

function mapProgress(value: string) {
  return PROGRESS_MAP[value.toLowerCase().trim()] ?? "inquiry";
}

export async function importDealsFromBuffer(buffer: Buffer) {
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet);

  let created = 0;
  let updated = 0;
  const errors: { row: number; message: string }[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const companyName = row["Company Name"]?.trim();
    const pic = row["PIC"]?.trim();

    if (!companyName || !pic) {
      errors.push({ row: i + 2, message: "Company Name and PIC are required" });
      continue;
    }

    const data = {
      companyName,
      pic,
      contactTel: getRowValue(row, ["Contact Tel"]) || null,
      contactEmail: getRowValue(row, ["Contact Email"]) || null,
      location: getRowValue(row, ["Project Location", "Location"]) || null,
      inquiry: getRowValue(row, ["Inquiry"]) || null,
      brand: getRowValue(row, ["Brand"]) || null,
      progress: mapProgress(row["Progress"] ?? row["Deal Status"] ?? "inquiry") as "inquiry",
      poNumber: getRowValue(row, ["PO Number"]) || null,
      excelRowId: `row-${i + 2}`,
    };

    const existing = await prisma.deal.findFirst({
      where: { excelRowId: data.excelRowId },
    });

    try {
      if (existing) {
        await prisma.deal.update({ where: { id: existing.id }, data });
        updated++;
      } else {
        await prisma.deal.create({
          data: {
            ...data,
            status: "open",
            activities: { create: [{ actionType: "created", actor: "import" }] },
            stageHistory: {
              create: [{ stage: data.progress, enteredAt: new Date() }],
            },
          },
        });
        created++;
      }
    } catch {
      errors.push({ row: i + 2, message: "Failed to import row" });
    }
  }

  await prisma.syncLog.create({
    data: {
      direction: "import",
      status: errors.length > 0 ? "partial" : "success",
      rowsAffected: created + updated,
      completedAt: new Date(),
    },
  });

  return { created, updated, errors };
}

export async function exportDealsToBuffer() {
  const deals = await prisma.deal.findMany({
    orderBy: { companyName: "asc" },
    include: {
      lineItems: { select: { qty: true, amount: true, totalAmount: true } },
      supplierItems: { select: { poNumber: true } },
    },
  });
  const serialized = deals.map((deal) =>
    serializeDeal(deal, {
      lineItems: deal.lineItems,
      supplierItems: deal.supplierItems,
    }),
  );

  const exportRows = serialized.map((deal) => ({
    "Company Name": deal.companyName,
    PIC: deal.pic,
    "Contact Tel": deal.contactTel ?? "",
    "Contact Email": deal.contactEmail ?? "",
    "Project Location": deal.location ?? "",
    Inquiry: deal.inquiry ?? "",
    Brand: deal.brand ?? "",
    Qty: deal.qty,
    Amount: deal.amount,
    "Total Amount": deal.totalAmount,
    "Deal Status": DEAL_STATUS_LABELS[deal.status],
    "PO Number": deal.poNumber ?? "",
    "Delivery Status": deal.deliveryStatus,
    Progress: deal.progress,
  }));

  const worksheet = XLSX.utils.json_to_sheet(exportRows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Deals");

  const lineItems = await prisma.dealLineItem.findMany({
    include: { deal: { select: { companyName: true } } },
  });
  if (lineItems.length > 0) {
    const lineRows = lineItems.map((item) => ({
      "Company Name": item.deal.companyName,
      Brand: item.brand,
      Item: item.itemName,
      Qty: Number(item.qty),
      "Unit Price": Number(item.unitPrice),
      Total: Number(item.totalAmount),
    }));
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(lineRows),
      "Line Items",
    );
  }

  await prisma.syncLog.create({
    data: {
      direction: "export",
      status: "success",
      rowsAffected: deals.length,
      completedAt: new Date(),
    },
  });

  return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

export { DEFAULT_COLUMN_MAP };
