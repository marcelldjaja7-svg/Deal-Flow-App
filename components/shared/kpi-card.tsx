type KpiCardProps = {
  label: string;
  value: string | number;
  subtext?: string;
};

export function KpiCard({ label, value, subtext }: KpiCardProps) {
  return (
    <div className="surface p-5 transition-shadow duration-200 hover:shadow-[var(--shadow-md)]">
      <p className="text-[13px] font-medium text-[var(--color-text-secondary)]">{label}</p>
      <p className="text-metric mt-2">{value}</p>
      {subtext ? (
        <p className="mt-1.5 text-[13px] tabular-nums text-[var(--color-text-secondary)]">
          {subtext}
        </p>
      ) : null}
    </div>
  );
}
