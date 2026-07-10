import type { DealProgress } from "@prisma/client";

import { DEAL_PROGRESS_LABELS } from "@/lib/deals/constants";

const progressStyles: Record<DealProgress, string> = {
  inquiry: "border-[#b3d9f7] bg-[#e8f4fd] text-[#0066cc]",
  quote: "border-[#f0d78c] bg-[#fff8e6] text-[#9a6700]",
  order_received: "border-[#a7e8c0] bg-[#e6f9ee] text-[#047857]",
  on_delivery: "border-[#93c5fd] bg-[#dbeafe] text-[#1d4ed8]",
  delivered: "border-[#86efac] bg-[#d1fae5] text-[#047857]",
  lost: "border-[#fca5a5] bg-[#fee2e2] text-[#b91c1c]",
};

type StatusPillProps = { kind: "progress"; value: DealProgress };

export function StatusPill(props: StatusPillProps) {
  return (
    <span
      className={`inline-flex items-center rounded-[var(--radius-sm)] border px-2 py-0.5 text-[11px] font-semibold tracking-wide ${progressStyles[props.value]}`}
    >
      {DEAL_PROGRESS_LABELS[props.value]}
    </span>
  );
}
