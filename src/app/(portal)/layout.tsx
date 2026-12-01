import Link from "next/link";
import { requirePageActor } from "@/server/auth/session";
import { cartService } from "@/server/services/cart.service";
import { quoteService } from "@/server/services/quote.service";
import { can, ROLE_LABEL } from "@/domain/roles";
import { logoutAction } from "@/server/actions/auth.actions";
import { BrandMark } from "@/components/brand";
import { NavLinks, type NavItem } from "@/components/nav-links";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const actor = await requirePageActor();
  const [cartCount, pending] = await Promise.all([
    can(actor.role, "cart:manage") ? cartService.count(actor) : Promise.resolve(0),
    can(actor.role, "quote:decide") ? quoteService.listPendingForApproval(actor) : Promise.resolve([]),
  ]);
  const approvalsBadge = pending.filter((q) => q.canDecide && !q.expired).length;

  const items: NavItem[] = [
    { href: "/", label: "Dashboard" },
    { href: "/catalogue", label: "Catalogue" },
    ...(can(actor.role, "cart:manage") ? [{ href: "/cart", label: "Cart", badge: cartCount }] : []),
    { href: "/quotes", label: "Quotes" },
    ...(can(actor.role, "quote:decide") ? [{ href: "/approvals", label: "Approvals", badge: approvalsBadge }] : []),
    { href: "/orders", label: "Orders" },
    ...(can(actor.role, "catalogue:manage") ? [{ href: "/admin", label: "Administration" }] : []),
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <header className="no-print sticky top-0 z-30 bg-primary text-white shadow">
        <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-2.5 sm:px-6">
          <Link href="/" aria-label="Dashboard">
            <BrandMark inverted />
          </Link>
          <nav aria-label="Main" className="hidden flex-1 items-center gap-1 lg:flex">
            <NavLinks items={items} />
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <div className="hidden text-right leading-tight sm:block">
              <p className="text-sm font-medium">{actor.name}</p>
              <p className="text-xs text-white/70">{ROLE_LABEL[actor.role]}</p>
            </div>
            <details className="relative">
              <summary className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-full bg-white/15 text-sm font-semibold hover:bg-white/25">
                {actor.name
                  .split(" ")
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase()}
              </summary>
              <div className="absolute right-0 mt-2 w-56 rounded-md border border-border bg-surface p-1 text-foreground shadow-lg">
                <div className="border-b border-border px-3 py-2">
                  <p className="truncate text-sm font-medium">{actor.email}</p>
                  {actor.department && <p className="truncate text-xs text-muted">{actor.department}</p>}
                </div>
                <Link href="/change-password" className="block rounded px-3 py-2 text-sm hover:bg-surface-muted">
                  Change password
                </Link>
                <form action={logoutAction}>
                  <button className="w-full rounded px-3 py-2 text-left text-sm text-danger hover:bg-danger-soft">Sign out</button>
                </form>
              </div>
            </details>
          </div>
        </div>
        <nav aria-label="Main (mobile)" className="flex gap-1 overflow-x-auto px-3 pb-2 lg:hidden">
          <NavLinks items={items} />
        </nav>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">{children}</main>
      <footer className="no-print border-t border-border bg-surface">
        <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-2 px-4 py-4 text-xs text-muted sm:px-6">
          <span>Exceed Enterprise Limited · ICT e-Catalogue for SIG ICT Services Department</span>
          <span>Products supplied through Harvey Norman · Prices in Solomon Islands Dollars (SBD)</span>
        </div>
      </footer>
    </div>
  );
}
