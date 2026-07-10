"use client";

import { useState } from "react";

import { Button } from "@/components/shared/button";

export function EmailReportButton() {
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleSend = async () => {
    setSending(true);
    setMessage(null);
    try {
      const response = await fetch("/api/reports/email", { method: "POST" });
      const json = await response.json();
      if (!response.ok) {
        setMessage(json.error ?? "Failed to send report");
        return;
      }
      setMessage(json.message ?? "Report sent successfully.");
    } catch {
      setMessage("Failed to send report.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-2">
      <Button variant="secondary" disabled={sending} onClick={handleSend}>
        {sending ? "Sending..." : "Email Report"}
      </Button>
      {message ? (
        <p className="max-w-sm text-right text-xs text-[var(--color-text-secondary)]">
          {message}
        </p>
      ) : null}
    </div>
  );
}
