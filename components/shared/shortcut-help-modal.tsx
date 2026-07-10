"use client";

import { Modal } from "@/components/shared/modal";

const SHORTCUTS = [
  { key: "N", action: "New deal (on Deals page)" },
  { key: "E", action: "Edit selected deal" },
  { key: "Esc", action: "Close panel or modal" },
  { key: "?", action: "Show this help" },
  { key: "Cmd/Ctrl + K", action: "Global search (planned)" },
];

export function ShortcutHelpModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title="Keyboard Shortcuts">
      <div className="space-y-2">
        {SHORTCUTS.map((shortcut) => (
          <div
            key={shortcut.key}
            className="flex items-center justify-between rounded-lg border border-[var(--color-border-subtle)] px-3 py-2 text-sm"
          >
            <span>{shortcut.action}</span>
            <kbd className="rounded bg-[var(--color-bg-secondary)] px-2 py-0.5 font-mono text-xs">
              {shortcut.key}
            </kbd>
          </div>
        ))}
      </div>
    </Modal>
  );
}
