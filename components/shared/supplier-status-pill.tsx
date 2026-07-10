import type { SupplierStatus } from "@prisma/client";

import { SUPPLIER_STATUS_LABELS } from "@/lib/deals/constants";

const supplierStyles: Record<SupplierStatus, string> = {
  waiting_quote: "bg-[#FFF8E6] text-[#B8860B]",
  po_issued: "bg-[#E8F4FD] text-[#0071E3]",
  on_delivery: "bg-[#DBEAFE] text-[#2563EB]",
  delivered: "bg-[#D1FAE5] text-[#059669]",
};

export function SupplierStatusPill({ status }: { status: SupplierStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium ${supplierStyles[status]}`}
    >
      {SUPPLIER_STATUS_LABELS[status]}
    </span>
  );
}
