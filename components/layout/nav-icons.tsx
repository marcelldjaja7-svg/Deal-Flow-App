type NavIconProps = {
  name:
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
  className?: string;
};

export function NavIcon({ name, className = "h-[18px] w-[18px]" }: NavIconProps) {
  const stroke = "currentColor";
  const props = {
    className,
    fill: "none",
    stroke,
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  switch (name) {
    case "dashboard":
      return (
        <svg viewBox="0 0 24 24" {...props}>
          <rect x="3" y="3" width="8" height="8" rx="1.5" />
          <rect x="13" y="3" width="8" height="5" rx="1.5" />
          <rect x="13" y="10" width="8" height="11" rx="1.5" />
          <rect x="3" y="13" width="8" height="8" rx="1.5" />
        </svg>
      );
    case "deals":
      return (
        <svg viewBox="0 0 24 24" {...props}>
          <path d="M4 7h16v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7z" />
          <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          <path d="M9 12h6" />
        </svg>
      );
    case "analytics":
      return (
        <svg viewBox="0 0 24 24" {...props}>
          <path d="M4 19V5" />
          <path d="M4 19h16" />
          <path d="M8 17V11" />
          <path d="M12 17V7" />
          <path d="M16 17v-4" />
        </svg>
      );
    case "customers":
      return (
        <svg viewBox="0 0 24 24" {...props}>
          <circle cx="9" cy="8" r="3" />
          <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
          <path d="M16 8h5" />
          <path d="M18.5 5.5v5" />
        </svg>
      );
    case "products":
      return (
        <svg viewBox="0 0 24 24" {...props}>
          <path d="M4 7l8-4 8 4v10l-8 4-8-4V7z" />
          <path d="M12 11v10" />
          <path d="M20 7l-8 4-8-4" />
        </svg>
      );
    case "supplier-directory":
      return (
        <svg viewBox="0 0 24 24" {...props}>
          <path d="M4 20V10l8-5 8 5v10" />
          <path d="M9 20v-6h6v6" />
        </svg>
      );
    case "suppliers":
      return (
        <svg viewBox="0 0 24 24" {...props}>
          <path d="M3 9h18v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9z" />
          <path d="M8 20V9" />
          <path d="M16 20V9" />
          <path d="M3 9l2.5-5h13L21 9" />
        </svg>
      );
    case "backlog":
      return (
        <svg viewBox="0 0 24 24" {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      );
    case "deliveries":
      return (
        <svg viewBox="0 0 24 24" {...props}>
          <path d="M4 8h12v9H4z" />
          <path d="M16 11h3l2 3v3h-5v-6z" />
          <circle cx="7.5" cy="18" r="1.5" />
          <circle cx="17.5" cy="18" r="1.5" />
        </svg>
      );
    case "settings":
      return (
        <svg viewBox="0 0 24 24" {...props}>
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
        </svg>
      );
  }
}
