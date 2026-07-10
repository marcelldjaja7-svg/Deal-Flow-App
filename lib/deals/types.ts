import type {
  ActivityActionType,
  CustomerDeliveryStatus,
  Deal,
  DealLineItem,
  DealProgress,
  LostReason,
  ProductMaster,
  SupplierPipelineItem,
} from "@prisma/client";

import type { SortableDealField } from "./constants";
import {
  calculateEtaDays,
  formatEtaLabel,
  getCustomerDeliveryStatusLabel,
} from "./delivery-status";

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
  customerDeliveryStatus: CustomerDeliveryStatus | null;
  expectedDeliveryDate: string | null;
  etaDays: number | null;
  etaLabel: string;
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
  inquiryDate: string | null;
  poDate: string | null;
  tags: string[];
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

export type DealListQuery = {
  search?: string;
  progress?: DealProgress;
  customerDeliveryStatus?: CustomerDeliveryStatus;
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
  customerDeliveryStatus?: CustomerDeliveryStatus | null;
  expectedDeliveryDate?: string | null;
  deliveryStart?: string | null;
  deliveryEnd?: string | null;
  deliveryNotes?: string | null;
  poNumber?: string | null;
  currency?: string;
  dealTotal?: number;
  inquiryDate?: string | null;
  poDate?: string | null;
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
  unitCost: number | null;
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
  supplierName: string;
  category: string;
  poNumber: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

export type SupplierItemInput = {
  supplierMasterId?: string | null;
  supplierName: string;
  category: string;
  poNumber?: string | null;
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

export type DealDetail = Omit<DealListItem, "lineItems"> & {
  lineItems: LineItemDto[];
  supplierItems: SupplierItemDto[];
  activities: ActivityDto[];
};

export type DealMutationHints = {
  warnings?: string[];
};

export type ProductCatalogFields = Pick<
  ProductMaster,
  "sku" | "name" | "brand" | "category" | "currency" | "listPrice" | "costPrice"
>;

export type SupplierPipelineRow = {
  id: string;
  supplierName: string;
  supplierMasterId: string | null;
  itemName: string;
  category: string;
  dealId: string | null;
  dealCompany: string | null;
  dealProgress: DealProgress | null;
  unitCost: number | null;
  totalCost: number | null;
  qty: number;
  amount: number;
  totalAmount: number;
  gpm: number | null;
  gpmPercent: number | null;
  currency: string;
  lineItemId: string;
};

export type { DealLineItem, SupplierPipelineItem };
