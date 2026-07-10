import Link from "next/link";

const OPERATIONS_LINKS = [
  { href: "/suppliers", label: "Supplier Pipeline" },
  { href: "/backlog", label: "Backlog" },
  { href: "/deliveries", label: "Deliveries" },
] as const;

export function OperationsCrossNav({ active }: { active: (typeof OPERATIONS_LINKS)[number]["href"] }) {
  return (
    <nav
      aria-label="Operations views"
      className="flex flex-wrap gap-2 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-secondary)] p-1"
    >
      {OPERATIONS_LINKS.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
            active === link.href
              ? "bg-white text-[var(--color-text-primary)] shadow-sm"
              : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
          }`}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
