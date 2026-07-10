"use client";

import { useEffect, useRef, useState } from "react";

import { Input } from "@/components/shared/input";

export type SupplierOption = {
  id: string;
  companyName: string;
};

type SupplierPickerProps = {
  value: string;
  supplierMasterId?: string | null;
  onChange: (value: { supplierName: string; supplierMasterId: string | null }) => void;
};

export function SupplierPicker({ value, onChange }: SupplierPickerProps) {
  const [query, setQuery] = useState(value);
  const [options, setOptions] = useState<SupplierOption[]>([]);
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (!query.trim()) {
      setOptions([]);
      return;
    }

    timer.current = setTimeout(async () => {
      const response = await fetch(
        `/api/supplier-directory?search=${encodeURIComponent(query.trim())}`,
      );
      if (!response.ok) return;
      const json = await response.json();
      setOptions((json.data ?? []).slice(0, 8));
      setOpen(true);
    }, 300);

    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [query]);

  return (
    <div className="relative">
      <Input
        label="Supplier"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          onChange({ supplierName: e.target.value, supplierMasterId: null });
        }}
        onFocus={() => options.length > 0 && setOpen(true)}
      />
      {open && options.length > 0 ? (
        <ul className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white shadow-lg">
          {options.map((option) => (
            <li key={option.id}>
              <button
                className="w-full px-3 py-2 text-left text-[13px] hover:bg-[var(--color-bg-muted)]"
                type="button"
                onClick={() => {
                  onChange({
                    supplierName: option.companyName,
                    supplierMasterId: option.id,
                  });
                  setQuery(option.companyName);
                  setOpen(false);
                }}
              >
                {option.companyName}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
