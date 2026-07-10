import type {
  Deal,
  DealProgress,
  DealStatus,
  LostReason,
} from "@prisma/client";

import type { SortableDealField } from "./constants";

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
  status: DealStatus;
  wonDate: string | null;
  lostReason: LostReason | null;
  deliveryStart: string | null;
  deliveryEnd: string | null;
  deliveryNotes: string | null;
  dealTotal: number;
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
  status?: DealStatus;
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
  status?: DealStatus;
  wonDate?: string | null;
  lostReason?: LostReason | null;
  deliveryStart?: string | null;
  deliveryEnd?: string | null;
  deliveryNotes?: string | null;
  currency?: string;
  nextActionDate?: string | null;
  nextActionNote?: string | null;
  tags?: string[];
  notes?: string | null;
};

export type BulkUpdateDealsInput = {
  ids: string[];
  progress?: DealProgress;
  status?: DealStatus;
};

export type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; errors: Record<string, string> };

export type DealRecord = Deal;
