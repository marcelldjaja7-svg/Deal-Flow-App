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
  collapsed,
  onNavigate,
}: {
  item: NavItem;
  isActive: boolean;
  badgeCount: number;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
      className={`group relative flex items-center gap-2.5 rounded-[var(--radius-sm)] px-2.5 py-2 text-[13px] transition-colors duration-150 ${
        collapsed ? "md:justify-center md:px-0" : ""
      } ${
        isActive
          ? "bg-[var(--sidebar-bg-active)] font-medium text-[var(--sidebar-text-active)]"
          : "font-normal text-[var(--sidebar-text)] hover:bg-[var(--sidebar-bg-hover)] hover:text-[var(--sidebar-text-hover)]"
      }`}
    >
      {isActive ? (
        <span
          aria-hidden
          className={`absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-[var(--sidebar-accent)] ${
            collapsed ? "md:hidden" : ""
          }`}
        />
      ) : null}
      <span
        className={`relative flex h-[18px] w-[18px] shrink-0 items-center justify-center transition-colors ${
          isActive
            ? "text-[var(--sidebar-accent)]"
            : "text-[var(--sidebar-text)] group-hover:text-[var(--sidebar-text-hover)]"
        }`}
      >
        <NavIcon name={item.icon} />
        {badgeCount > 0 && collapsed ? (
          <span className="absolute -right-1 -top-1 hidden h-2 w-2 rounded-full bg-[var(--color-danger)] md:block" />
        ) : null}
      </span>
      <span className={`flex-1 truncate ${collapsed ? "md:hidden" : ""}`}>
        {item.label}
      </span>
      {badgeCount > 0 ? (
        <span
          className={`min-w-[18px] rounded-[var(--radius-sm)] bg-[var(--color-danger)] px-1.5 py-0.5 text-center text-[10px] font-semibold leading-none text-white ${
            collapsed ? "md:hidden" : ""
          }`}
        >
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
  collapsed,
  onNavigate,
}: {
  title?: string;
  items: NavItem[];
  badges: NavBadges | null;
  isActive: (href: string) => boolean;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <div
      className={`space-y-0.5 ${
        title && collapsed
          ? "md:mt-2 md:border-t md:border-[var(--sidebar-border)] md:pt-2"
          : ""
      }`}
    >
      {title ? (
        <p
          className={`px-2.5 pb-1 pt-4 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--sidebar-section)] ${
            collapsed ? "md:hidden" : ""
          }`}
        >
          {title}
        </p>
      ) : null}
      {items.map((item) => (
        <NavLink
          key={item.href}
          item={item}
          isActive={isActive(item.href)}
          badgeCount={item.badgeKey && badges ? badges[item.badgeKey] : 0}
          collapsed={collapsed}
          onNavigate={onNavigate}
        />
      ))}
    </div>
  );
}

export function Sidebar({
  onNavigate,
  collapsed,
}: {
  onNavigate?: () => void;
  collapsed?: boolean;
}) {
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
        // optional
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
    <aside className="flex h-full w-[var(--sidebar-width)] flex-col border-r border-[var(--sidebar-border)] bg-[var(--sidebar-bg)]">
      <div className="border-b border-[var(--sidebar-border)] px-4 py-4">
        <div className={`flex items-center gap-2.5 ${collapsed ? "md:justify-center" : ""}`}>
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--sidebar-accent)] text-sm font-bold text-white">
            DF
          </div>
          <div className={`min-w-0 ${collapsed ? "md:hidden" : ""}`}>
            <h1 className="truncate text-[14px] font-semibold tracking-tight text-[var(--sidebar-text-active)]">
              Deal Flow
            </h1>
            <p className="truncate text-[11px] text-[var(--sidebar-text)]">
              Pipeline intelligence
            </p>
          </div>
        </div>
      </div>

      <nav className="flex flex-1 flex-col overflow-y-auto px-2 py-2">
        <NavSection
          items={operationsNav}
          badges={badges}
          isActive={isActive}
          collapsed={collapsed}
          onNavigate={onNavigate}
        />
        <NavSection
          title="Master Data"
          items={masterDataNav}
          badges={badges}
          isActive={isActive}
          collapsed={collapsed}
          onNavigate={onNavigate}
        />
        <NavSection
          title="Operations"
          items={pipelineNav}
          badges={badges}
          isActive={isActive}
          collapsed={collapsed}
          onNavigate={onNavigate}
        />

        <div className="mt-auto border-t border-[var(--sidebar-border)] pt-2 pb-2">
          <NavLink
            item={settingsNavItem}
            isActive={isActive(settingsNavItem.href)}
            badgeCount={0}
            collapsed={collapsed}
            onNavigate={onNavigate}
          />
        </div>
      </nav>
    </aside>
  );
}
