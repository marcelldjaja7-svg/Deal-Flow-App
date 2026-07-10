"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/shared/button";

type NetworkInfo = {
  laptopUrl: string;
  phoneUrls: string[];
  recommendedAppUrl: string | null;
};

export function MobileAccessPanel() {
  const [info, setInfo] = useState<NetworkInfo | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [instructions, setInstructions] = useState<string>("");

  useEffect(() => {
    void (async () => {
      const response = await fetch("/api/network/local");
      if (!response.ok) return;
      const json = await response.json();
      setInfo(json.data);
      setInstructions(json.instructions ?? "");
    })();
  }, []);

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(value);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      window.prompt("Copy this URL:", value);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-secondary)] p-4">
        <p className="text-eyebrow">On this laptop</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <code className="text-[13px] text-[var(--color-text-primary)]">
            {info?.laptopUrl ?? "http://localhost:3000"}
          </code>
          <Button
            size="sm"
            type="button"
            variant="secondary"
            onClick={() => void copy(info?.laptopUrl ?? "http://localhost:3000")}
          >
            {copied === info?.laptopUrl ? "Copied" : "Copy"}
          </Button>
          <a href={info?.laptopUrl ?? "http://localhost:3000"}>
            <Button size="sm" type="button" variant="ghost">
              Open
            </Button>
          </a>
        </div>
      </div>

      <div className="rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-secondary)] p-4">
        <p className="text-eyebrow">On your phone (same Wi‑Fi)</p>
        {info?.phoneUrls.length ? (
          <ul className="mt-2 space-y-2">
            {info.phoneUrls.map((url) => (
              <li key={url} className="flex flex-wrap items-center gap-2">
                <code className="text-[13px] text-[var(--color-accent)]">{url}</code>
                <Button size="sm" type="button" variant="secondary" onClick={() => void copy(url)}>
                  {copied === url ? "Copied" : "Copy"}
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-[13px] text-[var(--color-text-secondary)]">
            Start the server with <code>npm run dev</code>, then refresh. If no URL appears,
            find your laptop IP in System Settings / Network and use{" "}
            <code>http://YOUR_IP:3000</code>.
          </p>
        )}
        {info?.recommendedAppUrl ? (
          <p className="mt-3 text-[12px] text-[var(--color-text-tertiary)]">
            Set <code>APP_URL={info.recommendedAppUrl}</code> in <code>.env</code> for email report
            links.
          </p>
        ) : null}
      </div>

      <ol className="list-decimal space-y-1 pl-5 text-[13px] text-[var(--color-text-secondary)]">
        <li>On your laptop: <code>npm run dev</code></li>
        <li>Connect your phone to the same Wi‑Fi network</li>
        <li>Open one of the phone URLs above in Safari or Chrome</li>
        <li>Allow through firewall if macOS/Windows prompts you</li>
      </ol>

      {instructions ? (
        <p className="text-[12px] text-[var(--color-text-tertiary)]">{instructions}</p>
      ) : null}
    </div>
  );
}
