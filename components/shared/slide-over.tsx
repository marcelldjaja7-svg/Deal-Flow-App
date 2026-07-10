"use client";

import { useEffect } from "react";

import { Button } from "./button";

type SlideOverProps = {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  width?: "md" | "lg";
};

const widths = {
  md: "max-w-[480px]",
  lg: "max-w-[640px]",
};

export function SlideOver({
  open,
  title,
  subtitle,
  onClose,
  children,
  footer,
  width = "lg",
}: SlideOverProps) {
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        aria-label="Close panel"
        className="absolute inset-0 bg-black/45 backdrop-blur-sm"
        onClick={onClose}
        type="button"
      />
      <aside
        className={`relative z-10 flex h-full w-full ${widths[width]} flex-col border-l border-[var(--color-border-subtle)] bg-[var(--color-bg-primary)] shadow-[var(--shadow-lg)]`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="slide-over-title"
      >
        <div className="flex items-start justify-between border-b border-[var(--color-border-subtle)] px-6 py-5">
          <div>
            <h2 id="slide-over-title" className="text-title">
              {title}
            </h2>
            {subtitle ? (
              <p className="mt-1 text-[13px] text-[var(--color-text-secondary)]">{subtitle}</p>
            ) : null}
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} type="button">
            Close
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

        {footer ? (
          <div className="border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-secondary)] px-6 py-4">
            {footer}
          </div>
        ) : null}
      </aside>
    </div>
  );
}
