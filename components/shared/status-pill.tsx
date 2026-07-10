import type { DealProgress } from "@prisma/client";

import { DEAL_PROGRESS_LABELS } from "@/lib/deals/constants";

const progressStyles: Record<DealProgress, string> = {
  inquiry: "border-[#b3d9f7] bg-[#e8f4fd] text-[#0066cc]",
  quote: "border-[#f0d78c] bg-[#fff8e6] text-[#9a6700]",
  po_received: "border-[#a7e8c0] bg-[#e6f9ee] text-[#047857]",
  no_response: "border-[#fca5a5] bg-[#fee2e2] text-[#b91c1c]",
  done: "border-[#c4b5fd] bg-[#ede9fe] text-[#5b21b6]",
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
