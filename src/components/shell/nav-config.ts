import { can, type Role } from "@/domain/roles";

/** Icon keys (components can't cross the server→client boundary; see shell/icons.ts). */
export type NavIcon =
  | "dashboard"
  | "catalogue"
  | "cart"
  | "quotes"
  | "approvals"
  | "orders"
  | "products"
  | "categories"
  | "import"
  | "users"
  | "settings"
  | "emails"
  | "audit";

export type NavItem = {
  href: string;
  label: string;
  icon: NavIcon;
  badge?: number;
  /** "cart" items open the cart drawer instead of navigating. */
  action?: "cart";
};

export type NavGroup = { id: string; label: string; items: NavItem[]; collapsible?: boolean };

/**
 * Builds the sidebar for a role. Runs on the server so links a user can't use
 * are never sent to the browser (server actions still enforce access).
 */
export function buildNav(role: Role, counts: { cartUnits: number; approvals: number }): NavGroup[] {
  const groups: NavGroup[] = [
    {
      id: "workspace",
      label: "Workspace",
      items: [
        { href: "/", label: "Dashboard", icon: "dashboard" },
        { href: "/catalogue", label: "Catalogue", icon: "catalogue" },
      ],
    },
  ];

  const procurement: NavItem[] = [];
  if (can(role, "cart:manage")) {
    procurement.push({ href: "/cart", label: "Cart", icon: "cart", badge: counts.cartUnits, action: "cart" });
  }
  procurement.push({ href: "/quotes", label: "Quotes", icon: "quotes" });
  if (can(role, "quote:decide")) {
    procurement.push({ href: "/approvals", label: "Approvals", icon: "approvals", badge: counts.approvals });
  }
  procurement.push({ href: "/orders", label: can(role, "order:fulfil") ? "Order fulfilment" : "Orders", icon: "orders" });
  groups.push({ id: "procurement", label: "Procurement", items: procurement });

  if (can(role, "catalogue:manage")) {
    groups.push({
      id: "admin",
      label: "Administration",
      collapsible: true,
      items: [
        { href: "/admin/products", label: "Products", icon: "products" },
        { href: "/admin/categories", label: "Categories", icon: "categories" },
        { href: "/admin/import", label: "CSV import", icon: "import" },
        ...(can(role, "user:manage") ? [{ href: "/admin/users", label: "Users", icon: "users" as const }] : []),
        ...(can(role, "settings:manage") ? [{ href: "/admin/settings", label: "Settings", icon: "settings" as const }] : []),
        ...(can(role, "settings:manage") ? [{ href: "/admin/emails", label: "Email log", icon: "emails" as const }] : []),
        ...(can(role, "audit:read") ? [{ href: "/admin/audit", label: "Audit log", icon: "audit" as const }] : []),
      ],
    });
  }
  return groups;
}

export function isActivePath(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
