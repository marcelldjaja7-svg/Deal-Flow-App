import Link from "next/link";

type DashboardPanelProps = {
  title: string;
  href?: string;
  hrefLabel?: string;
  children: React.ReactNode;
  className?: string;
};

export function DashboardPanel({
  title,
  href,
  hrefLabel = "View all",
  children,
  className = "",
}: DashboardPanelProps) {
  return (
    <div className={`surface p-5 ${className}`}>
      <div className="flex items-center justify-between gap-3 border-b border-[var(--color-border-subtle)] pb-3">
        <h2 className="text-title text-base">{title}</h2>
        {href ? (
          <Link
            href={href}
            className="shrink-0 text-[13px] font-medium text-[var(--color-accent)] transition-colors hover:text-[var(--color-accent-hover)]"
          >
            {hrefLabel} →
          </Link>
        ) : null}
      </div>
      <div className="mt-4">{children}</div>
    </div>
  );
}

type StatBarProps = {
  label: string;
  value: number;
  displayValue?: string;
  max: number;
  tone?: "accent" | "success" | "danger" | "neutral";
};

const toneClasses = {
  accent: "bg-[var(--color-accent)]",
  success: "bg-[var(--color-success)]",
  danger: "bg-[var(--color-danger)]",
  neutral: "bg-[var(--color-text-tertiary)]",
};

export function StatBar({
  label,
  value,
  displayValue,
  max,
  tone = "accent",
}: StatBarProps) {
  const width = max > 0 ? Math.max((value / max) * 100, value > 0 ? 3 : 0) : 0;

  return (
    <div>
      <div className="mb-1.5 flex justify-between gap-3 text-[13px]">
        <span className="truncate font-medium text-[var(--color-text-primary)]">{label}</span>
        <span className="shrink-0 tabular-nums text-[var(--color-text-secondary)]">
          {displayValue ?? value}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-[var(--color-bg-tertiary)]">
        <div
          className={`h-full rounded-full transition-all duration-500 ease-out ${toneClasses[tone]}`}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}

type MonthBarProps = {
  label: string;
  won: number;
  lost: number;
  max: number;
};

export function MonthBar({ label, won, lost, max }: MonthBarProps) {
  const wonWidth = max > 0 ? (won / max) * 100 : 0;
  const lostWidth = max > 0 ? (lost / max) * 100 : 0;

  return (
    <div className="flex items-center gap-3 text-[13px]">
      <span className="w-9 shrink-0 text-[11px] font-medium tabular-nums text-[var(--color-text-secondary)]">
        {label}
      </span>
      <div className="flex flex-1 gap-0.5">
        <div
          className="h-5 rounded-[3px] bg-[var(--color-success)]"
          style={{ width: `${wonWidth}%`, minWidth: won > 0 ? "3px" : 0 }}
          title={`${won} won`}
        />
        <div
          className="h-5 rounded-[3px] bg-[var(--color-danger)]/85"
          style={{ width: `${lostWidth}%`, minWidth: lost > 0 ? "3px" : 0 }}
          title={`${lost} lost`}
        />
      </div>
      <span className="w-14 shrink-0 text-right text-[11px] tabular-nums text-[var(--color-text-tertiary)]">
        {won}W / {lost}L
      </span>
    </div>
  );
}
