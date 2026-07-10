import { getDashboardData } from "@/lib/dashboard/service";
import { listCustomerMasterData } from "@/lib/customers/service";
import { listSupplierMasters } from "@/lib/supplier-masters/service";
import {
  EXCEL_DEAL_COLUMN_LABELS,
  SUPPLIER_STATUS_LABELS,
} from "@/lib/deals/constants";
import { formatCurrency, formatDate } from "@/lib/format";

export type ReportData = Awaited<ReturnType<typeof gatherReportData>>;

export async function gatherReportData() {
  const [dashboard, customers, suppliers] = await Promise.all([
    getDashboardData(),
    listCustomerMasterData(),
    listSupplierMasters(),
  ]);

  return {
    generatedAt: new Date().toISOString(),
    dashboard,
    customers: customers.data,
    customerSummary: customers.summary,
    suppliers: suppliers.data,
    supplierSummary: suppliers.summary,
  };
}

function tableHeader(cells: string[]) {
  return `<tr>${cells.map((cell) => `<th style="padding:8px 12px;text-align:left;font-size:12px;color:#6e6e73;border-bottom:1px solid #e8e8ed;">${cell}</th>`).join("")}</tr>`;
}

function tableRow(cells: string[]) {
  return `<tr>${cells.map((cell) => `<td style="padding:8px 12px;font-size:13px;color:#1d1d1f;border-bottom:1px solid #f0f0f2;">${cell}</td>`).join("")}</tr>`;
}

export function renderReportEmail(data: ReportData, appUrl: string) {
  const dateLabel = formatDate(data.generatedAt);
  const { dashboard, customers, suppliers, customerSummary, supplierSummary } = data;

  const customerRows = customers
    .slice(0, 50)
    .map((customer) =>
      tableRow([
        customer.companyName,
        customer.pic,
        customer.contactTel ?? "—",
        customer.contactEmail ?? "—",
        customer.location ?? "—",
        String(customer.ordersReceived),
        formatCurrency(customer.ordersReceivedValue),
        formatCurrency(customer.openPipelineValue),
      ]),
    )
    .join("");

  const supplierRows = suppliers
    .slice(0, 50)
    .map((supplier) =>
      tableRow([
        supplier.companyName,
        supplier.pic ?? "—",
        supplier.contactTel ?? "—",
        supplier.location ?? "—",
        String(supplier.ordersGiven),
        formatCurrency(supplier.ordersGivenValue),
        String(supplier.activePos),
        SUPPLIER_STATUS_LABELS[supplier.progress],
      ]),
    )
    .join("");

  return `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:24px;background:#f5f5f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#1d1d1f;">
    <div style="max-width:900px;margin:0 auto;background:#fff;border:1px solid #e8e8ed;border-radius:12px;overflow:hidden;">
      <div style="padding:24px;border-bottom:1px solid #e8e8ed;">
        <p style="margin:0 0 4px;font-size:12px;color:#6e6e73;text-transform:uppercase;letter-spacing:0.04em;">ERP Sales & Deals Tracker</p>
        <h1 style="margin:0;font-size:24px;font-weight:600;">Pipeline Report</h1>
        <p style="margin:8px 0 0;font-size:14px;color:#6e6e73;">Generated ${dateLabel}</p>
      </div>

      <div style="padding:24px;">
        <h2 style="margin:0 0 12px;font-size:16px;">Summary</h2>
        <table style="width:100%;border-collapse:collapse;margin-bottom:24px;">
          ${tableRow(["Open deals", `${dashboard.kpis.openDeals.count} (${formatCurrency(dashboard.kpis.openDeals.value)})`])}
          ${tableRow(["Won this month", `${dashboard.kpis.wonThisMonth.count} (${formatCurrency(dashboard.kpis.wonThisMonth.value)})`])}
          ${tableRow(["Win rate (90d)", `${dashboard.kpis.winRate}%`])}
          ${tableRow(["Backlog", String(dashboard.kpis.backlogCount)])}
          ${tableRow(["Needs attention", String(dashboard.kpis.needsAttention)])}
          ${tableRow(["Active suppliers", String(dashboard.kpis.activeSuppliers)])}
          ${tableRow(["Orders received (customers)", String(customerSummary.totalOrdersReceived)])}
          ${tableRow(["Received value", formatCurrency(customerSummary.totalOrdersReceivedValue)])}
          ${tableRow(["Orders given (suppliers)", String(supplierSummary.totalOrdersGiven)])}
          ${tableRow(["Given value", formatCurrency(supplierSummary.totalOrdersGivenValue)])}
        </table>

        <h2 style="margin:0 0 12px;font-size:16px;">Pipeline Funnel</h2>
        <table style="width:100%;border-collapse:collapse;margin-bottom:24px;">
          ${tableHeader(["Stage", "Count", "Value"])}
          ${dashboard.pipelineFunnel
            .map((stage) =>
              tableRow([stage.label, String(stage.count), formatCurrency(stage.value)]),
            )
            .join("")}
        </table>

        <h2 style="margin:0 0 12px;font-size:16px;">Customer Information</h2>
        <table style="width:100%;border-collapse:collapse;margin-bottom:24px;">
          ${tableHeader([
            EXCEL_DEAL_COLUMN_LABELS.companyName,
            EXCEL_DEAL_COLUMN_LABELS.pic,
            EXCEL_DEAL_COLUMN_LABELS.contactTel,
            EXCEL_DEAL_COLUMN_LABELS.contactEmail,
            EXCEL_DEAL_COLUMN_LABELS.location,
            "Orders Received",
            "Received Value",
            "Open Pipeline",
          ])}
          ${customerRows || tableRow(["No customer records", "—", "—", "—", "—", "—", "—", "—"])}
        </table>

        <h2 style="margin:0 0 12px;font-size:16px;">Supplier Information</h2>
        <table style="width:100%;border-collapse:collapse;margin-bottom:24px;">
          ${tableHeader([
            "Company Name",
            "PIC",
            "Contact Tel",
            "Project Location",
            "Orders Given",
            "Given Value",
            "Active POs",
            "Progress",
          ])}
          ${supplierRows || tableRow(["No supplier records", "—", "—", "—", "—", "—", "—", "—"])}
        </table>

        <p style="margin:0;font-size:13px;">
          <a href="${appUrl}" style="color:#0071e3;text-decoration:none;">Open dashboard</a>
        </p>
      </div>
    </div>
  </body>
</html>`;
}
