import type { DealProgress, DealStatus } from "@prisma/client";

import {
  DEAL_PROGRESS_LABELS,
  DEAL_STATUS_LABELS,
} from "@/lib/deals/constants";

const progressStyles: Record<DealProgress, string> = {
  inquiry: "border-[#b3d9f7] bg-[#e8f4fd] text-[#0066cc]",
  quoting: "border-[#f0d78c] bg-[#fff8e6] text-[#9a6700]",
  negotiation: "border-[#d4b5f7] bg-[#f3e8ff] text-[#6d28d9]",
  order_received: "border-[#a7e8c0] bg-[#e6f9ee] text-[#047857]",
  won: "border-[#86efac] bg-[#d1fae5] text-[#047857]",
  in_delivery: "border-[#93c5fd] bg-[#dbeafe] text-[#1d4ed8]",
  completed: "border-[#d1d5db] bg-[#f3f4f6] text-[#4b5563]",
  lost: "border-[#fca5a5] bg-[#fee2e2] text-[#b91c1c]",
};

const statusStyles: Record<DealStatus, string> = {
  open: "border-[#b3d9f7] bg-[#e8f4fd] text-[#0066cc]",
  won: "border-[#86efac] bg-[#d1fae5] text-[#047857]",
  lost: "border-[#fca5a5] bg-[#fee2e2] text-[#b91c1c]",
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
      className={`inline-flex items-center rounded-[var(--radius-sm)] border px-2 py-0.5 text-[11px] font-semibold tracking-wide ${className}`}
    >
      {label}
    </span>
  );
}
