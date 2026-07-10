"use client";

import type { DealProgress, DealStatus } from "@prisma/client";
import { useEffect, useState } from "react";

const inputClass =
  "w-full min-w-[72px] rounded-[var(--radius-sm)] border border-transparent bg-transparent px-1.5 py-1 text-[13px] text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-border)] focus:border-[var(--color-accent)] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--color-accent-muted)]";

type EditableTextCellProps = {
  value: string | null | undefined;
  onSave: (value: string) => Promise<void>;
  align?: "left" | "right";
  placeholder?: string;
  multiline?: boolean;
};

export function EditableTextCell({
  value,
  onSave,
  align = "left",
  placeholder = "—",
  multiline = false,
}: EditableTextCellProps) {
  const [draft, setDraft] = useState(value ?? "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(value ?? "");
  }, [value]);

  const commit = async () => {
    const next = draft.trim();
    const current = (value ?? "").trim();
    if (next === current || saving) return;
    setSaving(true);
    try {
      await onSave(next);
    } finally {
      setSaving(false);
    }
  };

  if (multiline) {
    return (
      <textarea
        className={`${inputClass} min-h-[52px] resize-y`}
        disabled={saving}
        placeholder={placeholder}
        value={draft}
        onBlur={() => void commit()}
        onChange={(event) => setDraft(event.target.value)}
      />
    );
  }

  return (
    <input
      className={`${inputClass} ${align === "right" ? "text-right tabular-nums" : ""}`}
      disabled={saving}
      placeholder={placeholder}
      value={draft}
      onBlur={() => void commit()}
      onChange={(event) => setDraft(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.currentTarget.blur();
        }
      }}
    />
  );
}

type EditableNumberCellProps = {
  value: number;
  onSave: (value: number) => Promise<void>;
  readOnly?: boolean;
  readOnlyTitle?: string;
};

export function EditableNumberCell({
  value,
  onSave,
  readOnly,
  readOnlyTitle,
}: EditableNumberCellProps) {
  const [draft, setDraft] = useState(String(value));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  if (readOnly) {
    return (
      <span className="tabular-nums text-[var(--color-text-secondary)]" title={readOnlyTitle}>
        {value}
      </span>
    );
  }

  const commit = async () => {
    const parsed = Number(draft.replace(/[,$\s]/g, ""));
    if (!Number.isFinite(parsed) || parsed === value || saving) return;
    setSaving(true);
    try {
      await onSave(parsed);
    } finally {
      setSaving(false);
    }
  };

  return (
    <input
      className={`${inputClass} text-right tabular-nums`}
      disabled={saving}
      inputMode="decimal"
      value={draft}
      onBlur={() => void commit()}
      onChange={(event) => setDraft(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
      }}
    />
  );
}

type EditableSelectCellProps<T extends string> = {
  value: T;
  options: { value: T; label: string }[];
  onSave: (value: T) => Promise<void>;
};

export function EditableSelectCell<T extends string>({
  value,
  options,
  onSave,
}: EditableSelectCellProps<T>) {
  const [saving, setSaving] = useState(false);

  return (
    <select
      className={`${inputClass} cursor-pointer`}
      disabled={saving}
      value={value}
      onChange={async (event) => {
        const next = event.target.value as T;
        if (next === value) return;
        setSaving(true);
        try {
          await onSave(next);
        } finally {
          setSaving(false);
        }
      }}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

export type { DealProgress, DealStatus };
