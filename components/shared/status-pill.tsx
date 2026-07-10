import type { DealProgress, DealStatus } from "@prisma/client";

import {
  DEAL_PROGRESS_LABELS,
  DEAL_STATUS_LABELS,
} from "@/lib/deals/constants";

const progressStyles: Record<DealProgress, string> = {
  inquiry: "bg-[#E8F4FD] text-[#0071E3]",
  quoting: "bg-[#FFF8E6] text-[#B8860B]",
  negotiation: "bg-[#F3E8FF] text-[#7C3AED]",
  order_received: "bg-[#E6F9EE] text-[#059669]",
  won: "bg-[#D1FAE5] text-[#059669]",
  in_delivery: "bg-[#DBEAFE] text-[#2563EB]",
  completed: "bg-[#F3F4F6] text-[#6B7280]",
  lost: "bg-[#FEE2E2] text-[#DC2626]",
};

const statusStyles: Record<DealStatus, string> = {
  open: "bg-[#E8F4FD] text-[#0071E3]",
  won: "bg-[#D1FAE5] text-[#059669]",
  lost: "bg-[#FEE2E2] text-[#DC2626]",
};

type StatusPillProps =
  | { kind: "progress"; value: DealProgress }
  | { kind: "status"; value: DealStatus };

export function StatusPill(props: StatusPillProps) {
  const label =
    props.kind === "progress"
      ? DEAL_PROGRESS_LABELS[props.value]
      : DEAL_STATUS_LABELS[props.value];

  const className =
    props.kind === "progress"
      ? progressStyles[props.value]
      : statusStyles[props.value];

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium ${className}`}
    >
      {label}
    </span>
  );
}
