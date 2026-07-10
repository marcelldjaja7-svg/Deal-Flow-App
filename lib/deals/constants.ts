import type {
  BacklogPriority,
  BacklogReason,
  DealProgress,
  DealStatus,
  LostReason,
  SupplierStatus,
} from "@prisma/client";

export const DEAL_PROGRESS_LABELS: Record<DealProgress, string> = {
  inquiry: "Inquiry",
  quoting: "Quoting",
  negotiation: "Negotiation",
  order_received: "Order Received",
  won: "Won",
  in_delivery: "In Delivery",
  completed: "Completed",
  lost: "Lost",
};

export const DEAL_STATUS_LABELS: Record<DealStatus, string> = {
  open: "Open",
  won: "Won",
  lost: "Lost",
};

export const LOST_REASON_LABELS: Record<LostReason, string> = {
  price: "Lost on Price",
  competitor: "Lost to Competitor",
  timing: "Bad Timing",
  no_budget: "No Budget",
  no_response: "No Response",
  scope_change: "Scope Changed",
  other: "Other",
};

export const DEAL_PROGRESS_OPTIONS = Object.entries(DEAL_PROGRESS_LABELS).map(
  ([value, label]) => ({ value: value as DealProgress, label }),
);

export const DEAL_STATUS_OPTIONS = Object.entries(DEAL_STATUS_LABELS).map(
  ([value, label]) => ({ value: value as DealStatus, label }),
);

export const LOST_REASON_OPTIONS = Object.entries(LOST_REASON_LABELS).map(
  ([value, label]) => ({ value: value as LostReason, label }),
);

export const DELIVERY_REQUIRED_PROGRESS: DealProgress[] = [
  "order_received",
  "won",
  "in_delivery",
  "completed",
];

export const SORTABLE_DEAL_FIELDS = [
  "companyName",
  "pic",
  "brand",
  "progress",
  "status",
  "dealTotal",
  "deliveryEnd",
  "nextActionDate",
  "createdAt",
  "updatedAt",
] as const;

export type SortableDealField = (typeof SORTABLE_DEAL_FIELDS)[number];

export const DEFAULT_DEAL_SORT: SortableDealField = "updatedAt";

export const SUPPLIER_STATUS_LABELS = {
  waiting_quote: "Waiting for Quote",
  po_issued: "PO Issued",
  on_delivery: "On Delivery",
  delivered: "Delivered",
} as const;

export const SUPPLIER_STATUS_OPTIONS = (
  Object.entries(SUPPLIER_STATUS_LABELS) as [SupplierStatus, string][]
).map(([value, label]) => ({ value, label }));

export const BACKLOG_REASON_LABELS = {
  waiting_quote: "Waiting for Supplier Quote",
  internal_approval: "Internal Approval Pending",
  supplier_delay: "Supplier Delay",
  customer_hold: "Customer On Hold",
  budget_pending: "Budget Not Approved",
  other: "Other",
} as const;

export const BACKLOG_REASON_OPTIONS = (
  Object.entries(BACKLOG_REASON_LABELS) as [BacklogReason, string][]
).map(([value, label]) => ({ value, label }));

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
  status: "Deal Status",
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
  "status",
  "poNumber",
  "deliveryStatus",
] as const;

export const EXCEL_DEAL_COLUMNS = DEAL_TABLE_COLUMNS.map((key) => ({
  key,
  label: EXCEL_DEAL_COLUMN_LABELS[key],
}));

export const BACKLOG_PRIORITY_OPTIONS: { value: BacklogPriority; label: string }[] = [
  { value: "critical", label: "Critical" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

/** Active pipeline stages shown on the deals kanban board */
export const KANBAN_COLUMNS: DealProgress[] = [
  "inquiry",
  "quoting",
  "negotiation",
  "order_received",
  "won",
  "in_delivery",
];
