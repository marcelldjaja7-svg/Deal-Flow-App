import * as XLSX from "xlsx";

import prisma from "@/lib/prisma";
import { DEAL_PROGRESS_LABELS } from "@/lib/deals/constants";
import { serializeDeal } from "@/lib/deals/serialize";
import { importWorkbookFromBuffer } from "@/lib/excel/import-workbook";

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

export async function importDealsFromBuffer(
  buffer: Buffer,
  options?: { dealsMapping?: Record<string, string> },
) {
  return importWorkbookFromBuffer(buffer, options);
}

export async function exportDealsToBuffer() {
  const [deals, lineItems, supplierMasters, pipelineItems, backlogItems, products] =
    await Promise.all([
      prisma.deal.findMany({
        orderBy: { companyName: "asc" },
        include: {
          lineItems: { select: { qty: true, amount: true, totalAmount: true } },
          supplierItems: { select: { poNumber: true } },
        },
      }),
      prisma.dealLineItem.findMany({
        include: {
          deal: { select: { companyName: true } },
          product: { select: { sku: true } },
        },
      }),
      prisma.supplierMaster.findMany({ orderBy: { companyName: "asc" } }),
      prisma.supplierPipelineItem.findMany({
        include: { deal: { select: { companyName: true } } },
      }),
      prisma.backlogItem.findMany({
        include: { deal: { select: { companyName: true } } },
      }),
      prisma.productMaster.findMany({ orderBy: [{ brand: "asc" }, { name: "asc" }] }),
    ]);

  const serialized = deals.map((deal) =>
    serializeDeal(deal, {
      lineItems: deal.lineItems,
      supplierItems: deal.supplierItems,
    }),
  );

  const workbook = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(
      serialized.map((deal) => ({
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
        Progress: DEAL_PROGRESS_LABELS[deal.progress],
        "PO Number": deal.poNumber ?? "",
        "Supplier PO Numbers": deal.supplierPoNumbers.join(", "),
        "Delivery Status": deal.deliveryStatus,
        "Delivery Start": deal.deliveryStart ?? "",
        "Delivery End": deal.deliveryEnd ?? "",
      })),
    ),
    "Deals",
  );

  if (lineItems.length > 0) {
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(
        lineItems.map((item) => ({
          "Company Name": item.deal.companyName,
          SKU: item.product?.sku ?? "",
          Brand: item.brand,
          Item: item.itemName,
          Qty: Number(item.qty),
          "Unit Price": Number(item.unitPrice),
          Total: Number(item.totalAmount),
        })),
      ),
      "Line Items",
    );
  }

  if (supplierMasters.length > 0) {
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(
        supplierMasters.map((s) => ({
          "Company Name": s.companyName,
          PIC: s.pic ?? "",
          "Contact Tel": s.contactTel ?? "",
          "Contact Email": s.contactEmail ?? "",
          Location: s.location ?? "",
          Brand: s.brand ?? "",
          Status: s.progress,
          Notes: s.notes ?? "",
        })),
      ),
      "Suppliers",
    );
  }

  if (pipelineItems.length > 0) {
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(
        pipelineItems.map((item) => ({
          "Company Name": item.deal?.companyName ?? "",
          Supplier: item.supplierName,
          "Item Description": item.itemDescription,
          Status: item.status,
          "PO Number": item.poNumber ?? "",
          Qty: item.qty ? Number(item.qty) : "",
          Amount: item.amount ? Number(item.amount) : "",
          "Expected Delivery": item.expectedDeliveryDate?.toISOString().slice(0, 10) ?? "",
        })),
      ),
      "Supplier Pipeline",
    );
  }

  if (backlogItems.length > 0) {
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(
        backlogItems.map((item) => ({
          "Company Name": item.deal.companyName,
          Reason: item.reason,
          Priority: item.priority,
          "Follow Up Date": item.followUpDate?.toISOString().slice(0, 10) ?? "",
          Owner: item.owner ?? "",
          Notes: item.notes ?? "",
        })),
      ),
      "Backlog",
    );
  }

  const deliveryDeals = deals.filter((d) => d.deliveryEnd || d.deliveryStart);
  if (deliveryDeals.length > 0) {
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(
        deliveryDeals.map((deal) => ({
          "Company Name": deal.companyName,
          "Delivery Start": deal.deliveryStart?.toISOString().slice(0, 10) ?? "",
          "Delivery End": deal.deliveryEnd?.toISOString().slice(0, 10) ?? "",
          "Delivery Notes": deal.deliveryNotes ?? "",
          Progress: deal.progress,
        })),
      ),
      "Deliveries",
    );
  }

  if (products.length > 0) {
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(
        products.map((p) => ({
          SKU: p.sku ?? "",
          "Product Name": p.name,
          Brand: p.brand,
          Category: p.category ?? "",
          Description: p.description ?? "",
          Unit: p.unitOfMeasure,
          "List Price": p.listPrice ? Number(p.listPrice) : "",
          "Cost Price": p.costPrice ? Number(p.costPrice) : "",
          Currency: p.currency,
          Active: p.isActive ? "Active" : "Inactive",
          Notes: p.notes ?? "",
        })),
      ),
      "Products",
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
