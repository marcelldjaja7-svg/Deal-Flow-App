import type {
  ActivityActionType,
  BacklogPriority,
  BacklogReason,
  Deal,
  DealLineItem,
  DealProgress,
  LostReason,
  ProductMaster,
  SupplierPipelineItem,
  SupplierStatus,
} from "@prisma/client";

import type { SortableDealField } from "./constants";
import { getDeliveryStatusLabel } from "./delivery-status";
import type { ProcurementState } from "./procurement";

export type DealLineItemSummary = {
  id: string | null;
  brand: string;
  itemName: string;
  qty: number;
  amount: number;
  totalAmount: number;
};

export type DealListItem = {
  id: string;
  companyName: string;
  pic: string;
  contactTel: string | null;
  contactEmail: string | null;
  location: string | null;
  inquiry: string | null;
  brand: string | null;
  progress: DealProgress;
  wonDate: string | null;
  lostReason: LostReason | null;
  deliveryStart: string | null;
  deliveryEnd: string | null;
  deliveryNotes: string | null;
  dealTotal: number;
  poNumber: string | null;
  supplierPoNumbers: string[];
  qty: number;
  amount: number;
  totalAmount: number;
  lineItemCount: number;
  primaryLineItemId: string | null;
  lineItems: DealLineItemSummary[];
  deliveryStatus: string;
  currency: string;
  nextActionDate: string | null;
  nextActionNote: string | null;
  tags: string[];
  notes: string | null;
  isBacklogged: boolean;
  createdAt: string;
  updatedAt: string;
};

export type DealListQuery = {
  search?: string;
  progress?: DealProgress;
  includeBacklogged?: boolean;
  sort?: SortableDealField;
  order?: "asc" | "desc";
  page?: number;
  pageSize?: number;
};

export type DealListResponse = {
  data: DealListItem[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

export type DealInput = {
  companyName: string;
  pic: string;
  contactTel?: string | null;
  contactEmail?: string | null;
  location?: string | null;
  inquiry?: string | null;
  brand?: string | null;
  progress?: DealProgress;
  wonDate?: string | null;
  lostReason?: LostReason | null;
  deliveryStart?: string | null;
  deliveryEnd?: string | null;
  deliveryNotes?: string | null;
  poNumber?: string | null;
  currency?: string;
  dealTotal?: number;
  nextActionDate?: string | null;
  nextActionNote?: string | null;
  tags?: string[];
  notes?: string | null;
};

export type BulkUpdateDealsInput = {
  ids: string[];
  progress?: DealProgress;
};

export type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; errors: Record<string, string> };

export type DealRecord = Deal;

export type LineItemDto = {
  id: string;
  dealId: string;
  productId: string | null;
  sku: string | null;
  category: string | null;
  brand: string;
  itemName: string;
  qty: number;
  unitPrice: number;
  amount: number;
  taxPercent: number;
  totalAmount: number;
  currency: string | null;
  sortOrder: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

export type LineItemInput = {
  productId?: string | null;
  sku?: string | null;
  category?: string | null;
  brand: string;
  itemName: string;
  qty: number;
  unitPrice: number;
  taxPercent?: number;
  currency?: string | null;
  notes?: string | null;
};

export type SupplierItemDto = {
  id: string;
  dealId: string | null;
  supplierMasterId: string | null;
  lineItemId: string | null;
  supplierName: string;
  itemDescription: string;
  status: SupplierStatus;
  poNumber: string | null;
  quoteReceivedDate: string | null;
  poIssuedDate: string | null;
  expectedDeliveryDate: string | null;
  actualDeliveryDate: string | null;
  qty: number | null;
  amount: number | null;
  currency: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

export type SupplierItemInput = {
  supplierMasterId?: string | null;
  supplierName: string;
  itemDescription: string;
  lineItemId?: string | null;
  status?: SupplierStatus;
  poNumber?: string | null;
  quoteReceivedDate?: string | null;
  poIssuedDate?: string | null;
  expectedDeliveryDate?: string | null;
  actualDeliveryDate?: string | null;
  qty?: number | null;
  amount?: number | null;
  currency?: string | null;
  notes?: string | null;
};

export type ActivityDto = {
  id: string;
  dealId: string;
  actionType: ActivityActionType;
  fieldName: string | null;
  oldValue: string | null;
  newValue: string | null;
  actor: string;
  createdAt: string;
};

export type BacklogSummary = {
  id: string;
  reason: BacklogReason;
  priority: BacklogPriority;
  followUpDate: string | null;
  notes: string | null;
} | null;

export type DealDetail = Omit<DealListItem, "lineItems"> & {
  lineItems: LineItemDto[];
  supplierItems: SupplierItemDto[];
  activities: ActivityDto[];
  backlog: BacklogSummary;
  procurementState: ProcurementState;
  procurementLabel: string;
};

export type DealMutationHints = {
  suggestPromoteBacklog?: boolean;
  suggestProgressOnDelivery?: boolean;
  warnings?: string[];
};

export type ProductCatalogFields = Pick<
  ProductMaster,
  "sku" | "name" | "brand" | "category" | "currency" | "listPrice"
>;
