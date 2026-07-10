"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { NavIcon } from "@/components/layout/nav-icons";

type NavBadges = {
  deliveries: number;
  backlog: number;
  suppliers: number;
};

type NavItem = {
  href: string;
  label: string;
  icon:
    | "dashboard"
    | "deals"
    | "analytics"
    | "customers"
    | "products"
    | "supplier-directory"
    | "suppliers"
    | "backlog"
    | "deliveries"
    | "settings";
  badgeKey?: keyof NavBadges;
};

const operationsNav: NavItem[] = [
  { href: "/", label: "Dashboard", icon: "dashboard" },
  { href: "/deals", label: "Deals", icon: "deals" },
  { href: "/analytics", label: "Analytics", icon: "analytics" },
];

const masterDataNav: NavItem[] = [
  { href: "/customers", label: "Customers", icon: "customers" },
  {
    href: "/supplier-directory",
    label: "Suppliers",
    icon: "supplier-directory",
  },
  { href: "/products", label: "Products", icon: "products" },
];

const pipelineNav: NavItem[] = [
  {
    href: "/suppliers",
    label: "Supplier Pipeline",
    icon: "suppliers",
    badgeKey: "suppliers",
  },
  { href: "/backlog", label: "Backlog", icon: "backlog", badgeKey: "backlog" },
  {
    href: "/deliveries",
    label: "Deliveries",
    icon: "deliveries",
    badgeKey: "deliveries",
  },
];

const settingsNavItem: NavItem = {
  href: "/settings",
  label: "Settings",
  icon: "settings",
};

function NavLink({
  item,
  isActive,
  badgeCount,
  onNavigate,
}: {
  item: NavItem;
  isActive: boolean;
  badgeCount: number;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={`group relative flex items-center gap-3 rounded-md px-3 py-2 text-[13px] transition-colors ${
        isActive
          ? "bg-[var(--color-bg-tertiary)] font-medium text-[var(--color-text-primary)]"
          : "font-normal text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-tertiary)]/60 hover:text-[var(--color-text-primary)]"
      }`}
    >
      {isActive ? (
        <span
          aria-hidden
          className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-[var(--color-accent)]"
        />
      ) : null}
      <span
        className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center ${
          isActive
            ? "text-[var(--color-accent)]"
            : "text-[var(--color-text-tertiary)] group-hover:text-[var(--color-text-secondary)]"
        }`}
      >
        <NavIcon name={item.icon} />
      </span>
      <span className="flex-1 truncate">{item.label}</span>
      {badgeCount > 0 ? (
        <span className="min-w-[18px] rounded-md bg-[var(--color-danger)] px-1.5 py-0.5 text-center text-[10px] font-semibold leading-none text-white">
          {badgeCount > 99 ? "99+" : badgeCount}
        </span>
      ) : null}
    </Link>
  );
}

function NavSection({
  title,
  items,
  badges,
  isActive,
  onNavigate,
}: {
  title?: string;
  items: NavItem[];
  badges: NavBadges | null;
  isActive: (href: string) => boolean;
  onNavigate?: () => void;
}) {
  return (
    <div className="space-y-0.5">
      {title ? (
        <p className="px-3 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-tertiary)]">
          {title}
        </p>
      ) : null}
      {items.map((item) => (
        <NavLink
          key={item.href}
          item={item}
          isActive={isActive(item.href)}
          badgeCount={item.badgeKey && badges ? badges[item.badgeKey] : 0}
          onNavigate={onNavigate}
        />
      ))}
    </div>
  );
}

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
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

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <aside className="flex h-full w-56 flex-col border-r border-[var(--color-border-subtle)] bg-[var(--color-bg-primary)]">
      <div className="px-4 py-5">
        <h1 className="text-[15px] font-semibold tracking-tight text-[var(--color-text-primary)]">
          Deal Flow
        </h1>
      </div>

      <nav className="flex flex-1 flex-col overflow-y-auto px-2">
        <NavSection items={operationsNav} badges={badges} isActive={isActive} onNavigate={onNavigate} />
        <NavSection
          title="Master Data"
          items={masterDataNav}
          badges={badges}
          isActive={isActive}
          onNavigate={onNavigate}
        />
        <NavSection
          title="Operations"
          items={pipelineNav}
          badges={badges}
          isActive={isActive}
          onNavigate={onNavigate}
        />

        <div className="mt-auto border-t border-[var(--color-border-subtle)] pt-2 pb-3">
          <NavLink
            item={settingsNavItem}
            isActive={isActive(settingsNavItem.href)}
            badgeCount={0}
            onNavigate={onNavigate}
          />
        </div>
      </nav>
    </aside>
  );
}
