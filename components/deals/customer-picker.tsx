"use client";

import { useEffect, useRef, useState } from "react";

import { Input } from "@/components/shared/input";

export type CustomerOption = {
  companyName: string;
  pic: string;
  contactTel: string | null;
  contactEmail: string | null;
  location: string | null;
  brand: string | null;
  latestDealId: string | null;
};

type CustomerPickerProps = {
  onSelect: (customer: CustomerOption) => void;
};

export function CustomerPicker({ onSelect }: CustomerPickerProps) {
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<CustomerOption[]>([]);
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (!query.trim()) {
      setOptions([]);
      return;
    }

    timer.current = setTimeout(async () => {
      const response = await fetch(
        `/api/customers?search=${encodeURIComponent(query.trim())}`,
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
        label="Search existing customer"
        placeholder="Type company name..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => options.length > 0 && setOpen(true)}
      />
      {open && options.length > 0 ? (
        <ul className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white shadow-lg">
          {options.map((option) => (
            <li key={option.companyName}>
              <button
                className="w-full px-3 py-2 text-left text-[13px] hover:bg-[var(--color-bg-muted)]"
                type="button"
                onClick={() => {
                  onSelect(option);
                  setQuery("");
                  setOpen(false);
                }}
              >
                <span className="font-medium">{option.companyName}</span>
                {option.pic ? (
                  <span className="ml-2 text-[var(--color-text-tertiary)]">
                    {option.pic}
                  </span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
