type KpiCardProps = {
  label: string;
  value: string | number;
  subtext?: string;
};

export function KpiCard({ label, value, subtext }: KpiCardProps) {
  return (
    <div className="rounded-xl border border-[var(--color-border-subtle)] bg-white p-5 shadow-[var(--shadow-md)]">
      <p className="text-sm text-[var(--color-text-secondary)]">{label}</p>
      <p className="mt-1 text-3xl font-semibold tracking-tight text-[var(--color-text-primary)]">
        {value}
      </p>
      {subtext ? (
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">{subtext}</p>
      ) : null}
    </div>
  );
}
