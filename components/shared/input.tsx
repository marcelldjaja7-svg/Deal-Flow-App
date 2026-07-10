import type { InputHTMLAttributes } from "react";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string;
};

export function Input({ label, error, className = "", id, ...props }: InputProps) {
  const inputId = id ?? props.name;

  return (
    <div className="space-y-1.5">
      {label ? (
        <label
          htmlFor={inputId}
          className="block text-[12px] font-medium tracking-wide text-[var(--color-text-secondary)]"
        >
          {label}
        </label>
      ) : null}
      <input
        id={inputId}
        className={`h-9 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-primary)] px-3 text-[13px] text-[var(--color-text-primary)] outline-none transition-all placeholder:text-[var(--color-text-tertiary)] focus:border-[var(--color-accent)] focus:ring-2 focus:ring-[var(--color-accent-muted)] ${className}`}
        {...props}
      />
      {error ? <p className="text-[12px] text-[var(--color-danger)]">{error}</p> : null}
    </div>
  );
}
