"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { Sidebar } from "./sidebar";

const ROUTE_META: { match: (path: string) => boolean; section?: string; label: string }[] = [
  { match: (p) => p === "/", label: "Dashboard" },
  { match: (p) => p.startsWith("/deals"), label: "Deals" },
  { match: (p) => p.startsWith("/analytics"), label: "Analytics" },
  { match: (p) => p.startsWith("/customers"), section: "Master Data", label: "Customers" },
  { match: (p) => p.startsWith("/supplier-directory"), section: "Master Data", label: "Suppliers" },
  { match: (p) => p.startsWith("/products"), section: "Master Data", label: "Products" },
  { match: (p) => p.startsWith("/suppliers"), section: "Operations", label: "Supplier Pipeline" },
  { match: (p) => p.startsWith("/backlog"), section: "Operations", label: "Backlog" },
  { match: (p) => p.startsWith("/deliveries"), section: "Operations", label: "Deliveries" },
  { match: (p) => p.startsWith("/settings"), label: "Settings" },
];

function useCurrentPage() {
  const pathname = usePathname();
  return ROUTE_META.find((route) => route.match(pathname));
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const currentPage = useCurrentPage();

  useEffect(() => {
    if (localStorage.getItem("sidebar-collapsed") === "true") {
      setCollapsed(true);
    }
  }, []);

  const toggleCollapse = () => {
    setCollapsed((value) => {
      const next = !value;
      localStorage.setItem("sidebar-collapsed", String(next));
      return next;
    });
  };

  return (
    <div className="flex min-h-screen bg-[var(--color-bg-canvas)]">
      {mobileNavOpen ? (
        <button
          type="button"
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm md:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      ) : null}

      <div
        className={`fixed inset-y-0 left-0 z-50 w-[var(--sidebar-width)] transform transition-all duration-200 ease-out md:static md:z-auto md:translate-x-0 ${
          mobileNavOpen ? "translate-x-0" : "-translate-x-full"
        } ${collapsed ? "md:w-16" : "md:w-[var(--sidebar-width)]"}`}
      >
        <Sidebar
          collapsed={collapsed}
          onNavigate={() => setMobileNavOpen(false)}
        />
      </div>

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-[52px] items-center gap-2 border-b border-[var(--color-border)] bg-[rgba(255,255,255,0.85)] px-4 backdrop-blur-xl backdrop-saturate-150 md:px-6">
          <button
            type="button"
            aria-label="Open navigation"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-bg-tertiary)] md:hidden"
            onClick={() => setMobileNavOpen(true)}
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden
            >
              <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
            </svg>
          </button>
          <button
            type="button"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-bg-tertiary)] md:inline-flex"
            onClick={toggleCollapse}
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden
            >
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <path d="M9 4v16" strokeLinecap="round" />
            </svg>
          </button>
          <nav aria-label="Breadcrumb" className="flex min-w-0 flex-1 items-center gap-1.5 text-[13px]">
            {currentPage?.section ? (
              <>
                <span className="hidden text-[var(--color-text-tertiary)] sm:inline">
                  {currentPage.section}
                </span>
                <span className="hidden text-[var(--color-text-tertiary)] sm:inline" aria-hidden>
                  /
                </span>
              </>
            ) : null}
            <span className="truncate font-medium text-[var(--color-text-primary)]">
              {currentPage?.label ?? "Deal Flow"}
            </span>
          </nav>
        </header>
        <main className="flex-1 overflow-x-hidden bg-[var(--color-bg-canvas)] p-4 md:p-8 md:pt-6">
          {children}
        </main>
      </div>
    </div>
  );
}
