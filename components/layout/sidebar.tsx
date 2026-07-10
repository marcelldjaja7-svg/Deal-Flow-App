"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

type NavBadges = {
  deliveries: number;
  backlog: number;
  suppliers: number;
};

const navItems = [
  { href: "/", label: "Dashboard", icon: "▦", badgeKey: null },
  { href: "/deals", label: "Deals", icon: "◫", badgeKey: null },
  { href: "/suppliers", label: "Suppliers", icon: "◎", badgeKey: "suppliers" as const },
  { href: "/backlog", label: "Backlog", icon: "⏸", badgeKey: "backlog" as const },
  { href: "/deliveries", label: "Deliveries", icon: "📦", badgeKey: "deliveries" as const },
  { href: "/settings", label: "Settings", icon: "⚙", badgeKey: null },
];

export function Sidebar() {
  const pathname = usePathname();
  const [badges, setBadges] = useState<NavBadges | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadBadges() {
      try {
        const response = await fetch("/api/nav-badges");
        if (!response.ok) return;
        const json = await response.json();
        if (!cancelled) setBadges(json.data ?? json);
      } catch {
        // Badges are optional UI enhancement
      }
    }

    void loadBadges();
    const interval = setInterval(loadBadges, 60_000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  return (
    <aside className="flex h-full w-60 flex-col border-r border-[var(--color-border-subtle)] bg-[var(--color-bg-primary)]">
      <div className="border-b border-[var(--color-border-subtle)] px-5 py-4">
        <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-text-secondary)]">
          ERP Tracker
        </p>
        <h1 className="mt-1 text-base font-semibold text-[var(--color-text-primary)]">
          Sales & Deals
        </h1>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {navItems.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const badgeCount =
            item.badgeKey && badges ? badges[item.badgeKey] : 0;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-[rgba(0,113,227,0.1)] text-[var(--color-accent)]"
                  : "text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-tertiary)] hover:text-[var(--color-text-primary)]"
              }`}
            >
              <span aria-hidden className="text-base">
                {item.icon}
              </span>
              <span className="flex-1">{item.label}</span>
              {badgeCount > 0 ? (
                <span className="rounded-full bg-[var(--color-danger)] px-2 py-0.5 text-[10px] font-semibold text-white">
                  {badgeCount > 99 ? "99+" : badgeCount}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
