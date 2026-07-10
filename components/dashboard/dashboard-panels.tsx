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
    <div
      className={`rounded-xl border border-[var(--color-border-subtle)] bg-white p-5 shadow-[var(--shadow-md)] ${className}`}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
          {title}
        </h2>
        {href ? (
          <Link
            href={href}
            className="shrink-0 text-sm text-[var(--color-accent)] hover:underline"
          >
            {hrefLabel}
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
  const width = max > 0 ? Math.max((value / max) * 100, value > 0 ? 4 : 0) : 0;

  return (
    <div>
      <div className="mb-1 flex justify-between gap-3 text-sm">
        <span className="truncate text-[var(--color-text-primary)]">{label}</span>
        <span className="shrink-0 text-[var(--color-text-secondary)]">
          {displayValue ?? value}
        </span>
      </div>
      <div className="h-2 rounded-full bg-[var(--color-bg-tertiary)]">
        <div
          className={`h-2 rounded-full transition-all ${toneClasses[tone]}`}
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
    <div className="flex items-center gap-3 text-sm">
      <span className="w-10 shrink-0 text-xs text-[var(--color-text-secondary)]">
        {label}
      </span>
      <div className="flex flex-1 gap-1">
        <div
          className="h-6 rounded bg-[var(--color-success)]/80"
          style={{ width: `${wonWidth}%`, minWidth: won > 0 ? "4px" : 0 }}
          title={`${won} won`}
        />
        <div
          className="h-6 rounded bg-[var(--color-danger)]/70"
          style={{ width: `${lostWidth}%`, minWidth: lost > 0 ? "4px" : 0 }}
          title={`${lost} lost`}
        />
      </div>
      <span className="w-16 shrink-0 text-right text-xs text-[var(--color-text-tertiary)]">
        {won}W / {lost}L
      </span>
    </div>
  );
}
