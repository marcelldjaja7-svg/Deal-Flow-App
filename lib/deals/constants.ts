import type { CustomerDeliveryStatus, DealProgress } from "@prisma/client";

export const DEAL_PROGRESS_LABELS: Record<DealProgress, string> = {
  inquiry: "Inquiry",
  quote: "Quote",
  po_received: "PO Received",
  no_response: "No Response",
};

export const CUSTOMER_DELIVERY_STATUS_LABELS: Record<CustomerDeliveryStatus, string> = {
  waiting_for_warehouse: "Waiting for Warehouse",
  preparing_item: "Preparing Item",
  on_delivery: "On Delivery",
  delivered: "Delivered",
};

export const CLOSED_DEAL_PROGRESS: DealProgress[] = ["no_response"];

export const ACTIVE_PIPELINE_PROGRESS: DealProgress[] = [
  "inquiry",
  "quote",
  "po_received",
];

export const WON_DEAL_PROGRESS: DealProgress[] = ["po_received"];

export const LOST_REASON_LABELS = {
  price: "Lost on Price",
  competitor: "Lost to Competitor",
  timing: "Bad Timing",
  no_budget: "No Budget",
  no_response: "No Response",
  scope_change: "Scope Changed",
  other: "Other",
} as const;

export const LOST_REASON_OPTIONS = Object.entries(LOST_REASON_LABELS).map(
  ([value, label]) => ({ value: value as import("@prisma/client").LostReason, label }),
);

export const DEAL_PROGRESS_OPTIONS = Object.entries(DEAL_PROGRESS_LABELS).map(
  ([value, label]) => ({ value: value as DealProgress, label }),
);

export const CUSTOMER_DELIVERY_STATUS_OPTIONS = Object.entries(
  CUSTOMER_DELIVERY_STATUS_LABELS,
).map(([value, label]) => ({
  value: value as CustomerDeliveryStatus,
  label,
}));

/** Deals with a PO — show delivery status and expected delivery date fields */
export const DELIVERY_TRACKED_PROGRESS: DealProgress[] = ["po_received"];

export const SORTABLE_DEAL_FIELDS = [
  "companyName",
  "pic",
  "brand",
  "progress",
  "dealTotal",
  "expectedDeliveryDate",
  "inquiryDate",
  "poDate",
  "createdAt",
  "updatedAt",
] as const;

export type SortableDealField = (typeof SORTABLE_DEAL_FIELDS)[number];

export const DEFAULT_DEAL_SORT: SortableDealField = "updatedAt";

/** Excel-aligned column labels used across deals and master data tables */
export const EXCEL_DEAL_COLUMN_LABELS = {
  companyName: "Company Name",
  pic: "PIC",
  contactTel: "Contact Tel",
  contactEmail: "Contact Email",
  location: "Project Location",
  inquiry: "Inquiry",
  brand: "Brand",
  qty: "Qty",
  amount: "Amount",
  totalAmount: "Total Amount",
  poNumber: "PO Number",
  deliveryStatus: "Delivery Status",
  progress: "Progress",
} as const;

export const DEAL_TABLE_COLUMNS = [
  "companyName",
  "pic",
  "contactTel",
  "contactEmail",
  "location",
  "inquiry",
  "brand",
  "qty",
  "amount",
  "totalAmount",
  "progress",
  "poNumber",
  "deliveryStatus",
] as const;

export const EXCEL_DEAL_COLUMNS = DEAL_TABLE_COLUMNS.map((key) => ({
  key,
  label: EXCEL_DEAL_COLUMN_LABELS[key],
}));

/** Active pipeline stages shown on the deals kanban board */
export const KANBAN_COLUMNS: DealProgress[] = [
  "inquiry",
  "quote",
  "po_received",
  "no_response",
];
