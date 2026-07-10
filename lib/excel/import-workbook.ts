import * as XLSX from "xlsx";

import { assertBacklogConsistency } from "@/lib/backlog/consistency";
import { upsertBacklogForDeal } from "@/lib/backlog/service";
import prisma from "@/lib/prisma";
import {
  emptyResult,
  findSheet,
  getRowValue,
  mapBacklogPriority,
  mapBacklogReason,
  mapProgress,
  mapSupplierStatus,
  mergeResults,
  parseDate,
  parseNumber,
  type SheetImportResult,
} from "@/lib/excel/import-helpers";
import { mapRowWithMapping } from "@/lib/excel/preview";
import { findOrCreateProduct } from "@/lib/products/service";
import { findOrCreateSupplier } from "@/lib/supplier-masters/service";

export type ImportWorkbookOptions = {
  dealsMapping?: Record<string, string>;
};

function resolveField(
  row: Record<string, string>,
  mapping: Record<string, string> | undefined,
  field: string,
  aliases: string[],
): string {
  if (mapping && Object.keys(mapping).length > 0) {
    const mapped = mapRowWithMapping(row, mapping);
    if (mapped[field]) return mapped[field];
  }
  return getRowValue(row, aliases);
}

export type WorkbookImportSummary = {
  deals: SheetImportResult;
  lineItems: SheetImportResult;
  customers: SheetImportResult;
  suppliers: SheetImportResult;
  supplierPipeline: SheetImportResult;
  backlog: SheetImportResult;
  deliveries: SheetImportResult;
  products: SheetImportResult;
  sheetsFound: string[];
  created: number;
  updated: number;
  errors: { row: number; sheet: string; message: string }[];
};

async function findDealByCompany(companyName: string) {
  return prisma.deal.findFirst({
    where: {
      companyName: { equals: companyName },
    },
    orderBy: { updatedAt: "desc" },
  });
}

async function importDealsSheet(
  rows: Record<string, string>[],
  sheetName: string,
  columnMapping?: Record<string, string>,
): Promise<SheetImportResult> {
  const result = emptyResult();

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const companyName = resolveField(row, columnMapping, "companyName", [
      "Company Name",
      "Company",
    ]);
    const pic = resolveField(row, columnMapping, "pic", ["PIC", "Contact Name"]);

    if (!companyName || !pic) {
      result.errors.push({
        row: i + 2,
        sheet: sheetName,
        message: "Company Name and PIC are required",
      });
      continue;
    }

    const excelRowId =
      resolveField(row, columnMapping, "excelRowId", ["Row ID", "Excel Row ID"]) ||
      `deals-row-${i + 2}`;
    const progress = mapProgress(
      resolveField(row, columnMapping, "progress", ["Progress", "Stage"]) ||
        resolveField(row, columnMapping, "status", ["Deal Status", "Status", "Outcome"]) ||
        "inquiry",
    );

    const data = {
      companyName,
      pic,
      contactTel:
        resolveField(row, columnMapping, "contactTel", ["Contact Tel", "Phone"]) ||
        null,
      contactEmail:
        resolveField(row, columnMapping, "contactEmail", [
          "Contact Email",
          "Email",
        ]) || null,
      location:
        resolveField(row, columnMapping, "location", [
          "Project Location",
          "Location",
          "Address",
        ]) || null,
      inquiry: resolveField(row, columnMapping, "inquiry", ["Inquiry", "RFQ"]) || null,
      brand: resolveField(row, columnMapping, "brand", ["Brand"]) || null,
      progress,
      poNumber:
        resolveField(row, columnMapping, "poNumber", ["PO Number", "PO#"]) || null,
      deliveryNotes:
        resolveField(row, columnMapping, "deliveryNotes", ["Delivery Notes"]) || null,
      deliveryStart: parseDate(
        resolveField(row, columnMapping, "deliveryStart", ["Delivery Start"]),
      ),
      deliveryEnd: parseDate(
        resolveField(row, columnMapping, "deliveryEnd", [
          "Delivery End",
          "Delivery Date",
        ]),
      ),
      excelRowId,
    };

    const existing = await prisma.deal.findFirst({
      where: {
        OR: [{ excelRowId }, { companyName, inquiry: data.inquiry ?? "" }],
      },
    });

    try {
      if (existing) {
        await prisma.deal.update({ where: { id: existing.id }, data });
        result.updated++;
      } else {
        await prisma.deal.create({
          data: {
            ...data,
            activities: { create: [{ actionType: "created", actor: "import" }] },
            stageHistory: {
              create: [{ stage: progress, enteredAt: new Date() }],
            },
          },
        });
        result.created++;
      }
    } catch {
      result.errors.push({
        row: i + 2,
        sheet: sheetName,
        message: "Failed to import deal row",
      });
    }
  }

  return result;
}

async function importLineItemsSheet(
  rows: Record<string, string>[],
  sheetName: string,
): Promise<SheetImportResult> {
  const result = emptyResult();

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const companyName = getRowValue(row, ["Company Name", "Company", "Deal"]);
    const itemName = getRowValue(row, ["Item", "Item Name", "Product Name"]);
    const brand = getRowValue(row, ["Brand"]) || "General";

    if (!companyName || !itemName) {
      result.errors.push({
        row: i + 2,
        sheet: sheetName,
        message: "Company Name and Item are required",
      });
      continue;
    }

    const deal = await findDealByCompany(companyName);
    if (!deal) {
      result.errors.push({
        row: i + 2,
        sheet: sheetName,
        message: `Deal not found for company: ${companyName}`,
      });
      continue;
    }

    const qty = parseNumber(getRowValue(row, ["Qty", "Quantity"])) ?? 1;
    const unitPrice =
      parseNumber(getRowValue(row, ["Unit Price", "Price"])) ?? 0;
    const amount = parseNumber(getRowValue(row, ["Amount"])) ?? qty * unitPrice;
    const total =
      parseNumber(getRowValue(row, ["Total", "Total Amount"])) ?? amount;
    const sku = getRowValue(row, ["SKU", "Product SKU"]);
    const category = getRowValue(row, ["Category"]) || null;

    let productId: string | null = null;
    if (sku) {
      const product = await prisma.productMaster.findUnique({ where: { sku } });
      productId = product?.id ?? null;
    }

    if (!productId) {
      productId = await findOrCreateProduct({
        name: itemName,
        brand,
        unitPrice,
        currency: deal.currency,
        sku: sku || null,
        category,
      });
    }

    try {
      await prisma.dealLineItem.create({
        data: {
          dealId: deal.id,
          productId,
          brand,
          itemName,
          qty,
          unitPrice,
          amount,
          totalAmount: total,
        },
      });
      result.created++;
    } catch {
      result.errors.push({
        row: i + 2,
        sheet: sheetName,
        message: "Failed to import line item",
      });
    }
  }

  return result;
}

async function importCustomersSheet(
  rows: Record<string, string>[],
  sheetName: string,
): Promise<SheetImportResult> {
  const result = emptyResult();

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const companyName = getRowValue(row, ["Company Name", "Company"]);
    const pic = getRowValue(row, ["PIC", "Contact Name"]);

    if (!companyName) {
      result.errors.push({
        row: i + 2,
        sheet: sheetName,
        message: "Company Name is required",
      });
      continue;
    }

    const data = {
      companyName,
      pic: pic || "—",
      contactTel: getRowValue(row, ["Contact Tel", "Phone"]) || null,
      contactEmail: getRowValue(row, ["Contact Email", "Email"]) || null,
      location:
        getRowValue(row, ["Project Location", "Location", "Address"]) || null,
      brand: getRowValue(row, ["Brand"]) || null,
      inquiry:
        getRowValue(row, ["Inquiry", "Notes"]) ||
        `Customer record imported from ${sheetName}`,
    };

    const existing = await findDealByCompany(companyName);

    try {
      if (existing) {
        await prisma.deal.update({
          where: { id: existing.id },
          data: {
            pic: data.pic,
            contactTel: data.contactTel,
            contactEmail: data.contactEmail,
            location: data.location ?? existing.location,
            brand: data.brand ?? existing.brand,
          },
        });
        result.updated++;
      } else {
        await prisma.deal.create({
          data: {
            ...data,
            progress: "inquiry",
            excelRowId: `customer-row-${i + 2}`,
            activities: { create: [{ actionType: "created", actor: "import" }] },
            stageHistory: {
              create: [{ stage: "inquiry", enteredAt: new Date() }],
            },
          },
        });
        result.created++;
      }
    } catch {
      result.errors.push({
        row: i + 2,
        sheet: sheetName,
        message: "Failed to import customer",
      });
    }
  }

  return result;
}

async function importSuppliersSheet(
  rows: Record<string, string>[],
  sheetName: string,
): Promise<SheetImportResult> {
  const result = emptyResult();

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const companyName = getRowValue(row, [
      "Company Name",
      "Supplier",
      "Supplier Name",
    ]);

    if (!companyName) {
      result.errors.push({
        row: i + 2,
        sheet: sheetName,
        message: "Company Name is required",
      });
      continue;
    }

    const data = {
      companyName,
      pic: getRowValue(row, ["PIC", "Contact Name"]) || null,
      contactTel: getRowValue(row, ["Contact Tel", "Phone"]) || null,
      contactEmail: getRowValue(row, ["Contact Email", "Email"]) || null,
      location: getRowValue(row, ["Location", "Project Location"]) || null,
      inquiry: getRowValue(row, ["Inquiry", "Products"]) || null,
      brand: getRowValue(row, ["Brand"]) || null,
      progress: mapSupplierStatus(
        getRowValue(row, ["Status", "Progress"]) || "waiting_quote",
      ),
      notes: getRowValue(row, ["Notes"]) || null,
    };

    const existing = await prisma.supplierMaster.findFirst({
      where: { companyName: { equals: companyName } },
    });

    try {
      if (existing) {
        await prisma.supplierMaster.update({
          where: { id: existing.id },
          data,
        });
        result.updated++;
      } else {
        await prisma.supplierMaster.create({ data });
        result.created++;
      }
    } catch {
      result.errors.push({
        row: i + 2,
        sheet: sheetName,
        message: "Failed to import supplier",
      });
    }
  }

  return result;
}

async function importSupplierPipelineSheet(
  rows: Record<string, string>[],
  sheetName: string,
): Promise<SheetImportResult> {
  const result = emptyResult();

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const supplierName = getRowValue(row, ["Supplier", "Supplier Name"]);
    const itemDescription = getRowValue(row, [
      "Item",
      "Item Description",
      "Description",
    ]);
    const companyName = getRowValue(row, ["Company Name", "Deal", "Customer"]);

    if (!supplierName || !itemDescription) {
      result.errors.push({
        row: i + 2,
        sheet: sheetName,
        message: "Supplier and Item Description are required",
      });
      continue;
    }

    let dealId: string | null = null;
    if (companyName) {
      const deal = await findDealByCompany(companyName);
      dealId = deal?.id ?? null;
    }

    const data = {
      supplierName,
      itemDescription,
      dealId,
      status: mapSupplierStatus(getRowValue(row, ["Status"]) || "waiting_quote"),
      poNumber: getRowValue(row, ["PO Number", "PO#"]) || null,
      qty: parseNumber(getRowValue(row, ["Qty", "Quantity"])),
      amount: parseNumber(getRowValue(row, ["Amount", "Value"])),
      expectedDeliveryDate: parseDate(
        getRowValue(row, ["Expected Delivery", "Delivery Date"]),
      ),
      notes: getRowValue(row, ["Notes"]) || null,
    };

    try {
      const supplierMasterId = await findOrCreateSupplier({
        companyName: supplierName,
      });

      await prisma.supplierPipelineItem.create({
        data: { ...data, supplierMasterId },
      });
      result.created++;
    } catch {
      result.errors.push({
        row: i + 2,
        sheet: sheetName,
        message: "Failed to import pipeline item",
      });
    }
  }

  return result;
}

async function importBacklogSheet(
  rows: Record<string, string>[],
  sheetName: string,
): Promise<SheetImportResult> {
  const result = emptyResult();

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const companyName = getRowValue(row, ["Company Name", "Company", "Deal"]);

    if (!companyName) {
      result.errors.push({
        row: i + 2,
        sheet: sheetName,
        message: "Company Name is required",
      });
      continue;
    }

    const deal = await findDealByCompany(companyName);
    if (!deal) {
      result.errors.push({
        row: i + 2,
        sheet: sheetName,
        message: `Deal not found: ${companyName}`,
      });
      continue;
    }

    const backlogData = {
      reason: mapBacklogReason(getRowValue(row, ["Reason"]) || "other"),
      priority: mapBacklogPriority(getRowValue(row, ["Priority"]) || "medium"),
      notes: getRowValue(row, ["Notes"]) || null,
      followUpDate: parseDate(getRowValue(row, ["Follow Up Date", "Follow-up"])),
      owner: getRowValue(row, ["Owner"]) || null,
    };

    try {
      const hadActive = await prisma.backlogItem.findFirst({
        where: { dealId: deal.id, resolvedAt: null },
      });

      await prisma.$transaction(async (tx) => {
        await upsertBacklogForDeal(
          {
            dealId: deal.id,
            reason: backlogData.reason,
            priority: backlogData.priority,
            notes: backlogData.notes,
            followUpDate: backlogData.followUpDate,
            owner: backlogData.owner,
          },
          { tx, logActivity: true },
        );
      });
      await assertBacklogConsistency(deal.id);

      if (hadActive) {
        result.updated++;
      } else {
        result.created++;
      }
    } catch {
      result.errors.push({
        row: i + 2,
        sheet: sheetName,
        message: "Failed to import backlog item",
      });
    }
  }

  return result;
}

async function importDeliveriesSheet(
  rows: Record<string, string>[],
  sheetName: string,
): Promise<SheetImportResult> {
  const result = emptyResult();

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const companyName = getRowValue(row, ["Company Name", "Company", "Deal"]);

    if (!companyName) {
      result.errors.push({
        row: i + 2,
        sheet: sheetName,
        message: "Company Name is required",
      });
      continue;
    }

    const deal = await findDealByCompany(companyName);
    if (!deal) {
      result.errors.push({
        row: i + 2,
        sheet: sheetName,
        message: `Deal not found: ${companyName}`,
      });
      continue;
    }

    const deliveryStart = parseDate(getRowValue(row, ["Delivery Start"]));
    const deliveryEnd = parseDate(
      getRowValue(row, ["Delivery End", "Due Date", "Delivery Date"]),
    );

    try {
      await prisma.deal.update({
        where: { id: deal.id },
        data: {
          deliveryStart: deliveryStart ?? deal.deliveryStart,
          deliveryEnd: deliveryEnd ?? deal.deliveryEnd,
          deliveryNotes:
            getRowValue(row, ["Delivery Notes", "Notes"]) || deal.deliveryNotes,
          progress: deliveryEnd
            ? mapProgress(
                getRowValue(row, ["Progress"]) || "on_delivery",
              )
            : deal.progress,
        },
      });
      result.updated++;
    } catch {
      result.errors.push({
        row: i + 2,
        sheet: sheetName,
        message: "Failed to import delivery",
      });
    }
  }

  return result;
}

async function importProductsSheet(
  rows: Record<string, string>[],
  sheetName: string,
): Promise<SheetImportResult> {
  const result = emptyResult();

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const name = getRowValue(row, ["Product Name", "Name", "Item"]);
    const brand = getRowValue(row, ["Brand"]);

    if (!name || !brand) {
      result.errors.push({
        row: i + 2,
        sheet: sheetName,
        message: "Product Name and Brand are required",
      });
      continue;
    }

    const sku = getRowValue(row, ["SKU", "Product SKU"]) || null;
    const data = {
      sku,
      name,
      brand,
      category: getRowValue(row, ["Category"]) || null,
      description: getRowValue(row, ["Description"]) || null,
      unitOfMeasure: getRowValue(row, ["Unit", "UOM"]) || "pcs",
      listPrice: parseNumber(getRowValue(row, ["List Price", "Price"])),
      costPrice: parseNumber(getRowValue(row, ["Cost Price", "Cost"])),
      currency: getRowValue(row, ["Currency"]) || "USD",
      isActive: getRowValue(row, ["Active", "Status"]).toLowerCase() !== "inactive",
      notes: getRowValue(row, ["Notes"]) || null,
    };

    const existing = sku
      ? await prisma.productMaster.findUnique({ where: { sku } })
      : await prisma.productMaster.findFirst({
          where: { name: { equals: name }, brand: { equals: brand } },
        });

    try {
      if (existing) {
        await prisma.productMaster.update({
          where: { id: existing.id },
          data,
        });
        result.updated++;
      } else {
        await prisma.productMaster.create({ data });
        result.created++;
      }
    } catch {
      result.errors.push({
        row: i + 2,
        sheet: sheetName,
        message: "Failed to import product",
      });
    }
  }

  return result;
}

function readSheetRows(workbook: XLSX.WorkBook, sheetName: string) {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) return [];
  return XLSX.utils.sheet_to_json<Record<string, string>>(sheet);
}

export async function importWorkbookFromBuffer(
  buffer: Buffer,
  options?: ImportWorkbookOptions,
): Promise<WorkbookImportSummary> {
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const sheetNames = workbook.SheetNames;
  const sheetsFound: string[] = [];

  const dealsSheet = findSheet(sheetNames, ["deals", "deal"]);
  const lineItemsSheet = findSheet(sheetNames, [
    "lineitems",
    "line items",
    "items",
  ]);
  const customersSheet = findSheet(sheetNames, ["customers", "customer"]);
  const suppliersSheet = findSheet(sheetNames, [
    "suppliers",
    "supplier directory",
    "supplier masters",
  ]);
  const pipelineSheet = findSheet(sheetNames, [
    "supplier pipeline",
    "pipeline",
    "procurement",
  ]);
  const backlogSheet = findSheet(sheetNames, ["backlog"]);
  const deliveriesSheet = findSheet(sheetNames, [
    "deliveries",
    "delivery",
  ]);
  const productsSheet = findSheet(sheetNames, ["products", "product catalog"]);

  const dealsMapping = options?.dealsMapping;
  const deals = dealsSheet
    ? await importDealsSheet(
        readSheetRows(workbook, dealsSheet),
        dealsSheet,
        dealsMapping,
      )
    : sheetNames.length === 1
      ? await importDealsSheet(
          readSheetRows(workbook, sheetNames[0]),
          sheetNames[0],
          dealsMapping,
        )
      : emptyResult();

  if (dealsSheet || sheetNames.length === 1) {
    sheetsFound.push(dealsSheet ?? sheetNames[0]);
  }

  const lineItems = lineItemsSheet
    ? await importLineItemsSheet(
        readSheetRows(workbook, lineItemsSheet),
        lineItemsSheet,
      )
    : emptyResult();
  if (lineItemsSheet) sheetsFound.push(lineItemsSheet);

  const customers = customersSheet
    ? await importCustomersSheet(
        readSheetRows(workbook, customersSheet),
        customersSheet,
      )
    : emptyResult();
  if (customersSheet) sheetsFound.push(customersSheet);

  const suppliers = suppliersSheet
    ? await importSuppliersSheet(
        readSheetRows(workbook, suppliersSheet),
        suppliersSheet,
      )
    : emptyResult();
  if (suppliersSheet) sheetsFound.push(suppliersSheet);

  const supplierPipeline = pipelineSheet
    ? await importSupplierPipelineSheet(
        readSheetRows(workbook, pipelineSheet),
        pipelineSheet,
      )
    : emptyResult();
  if (pipelineSheet) sheetsFound.push(pipelineSheet);

  const backlog = backlogSheet
    ? await importBacklogSheet(readSheetRows(workbook, backlogSheet), backlogSheet)
    : emptyResult();
  if (backlogSheet) sheetsFound.push(backlogSheet);

  const deliveries = deliveriesSheet
    ? await importDeliveriesSheet(
        readSheetRows(workbook, deliveriesSheet),
        deliveriesSheet,
      )
    : emptyResult();
  if (deliveriesSheet) sheetsFound.push(deliveriesSheet);

  const products = productsSheet
    ? await importProductsSheet(
        readSheetRows(workbook, productsSheet),
        productsSheet,
      )
    : emptyResult();
  if (productsSheet) sheetsFound.push(productsSheet);

  const totals = mergeResults(
    deals,
    lineItems,
    customers,
    suppliers,
    supplierPipeline,
    backlog,
    deliveries,
    products,
  );

  await prisma.syncLog.create({
    data: {
      direction: "import",
      status: totals.errors.length > 0 ? "partial" : "success",
      rowsAffected: totals.created + totals.updated,
      completedAt: new Date(),
    },
  });

  return {
    deals,
    lineItems,
    customers,
    suppliers,
    supplierPipeline,
    backlog,
    deliveries,
    products,
    sheetsFound,
    created: totals.created,
    updated: totals.updated,
    errors: totals.errors,
  };
}
