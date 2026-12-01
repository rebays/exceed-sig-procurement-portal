import { requirePagePermission } from "@/server/auth/session";
import { NavLinks } from "@/components/nav-links";

const ADMIN_NAV = [
  { href: "/admin/products", label: "Products" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/import", label: "CSV import" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/settings", label: "Settings" },
  { href: "/admin/audit", label: "Audit log" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requirePagePermission("catalogue:manage");
  return (
    <div className="grid gap-6 lg:grid-cols-[200px_1fr]">
      <aside>
        <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wide text-muted">Administration</p>
        <nav aria-label="Administration" className="flex gap-1 overflow-x-auto lg:flex-col">
          <NavLinks items={ADMIN_NAV} variant="side" />
        </nav>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
