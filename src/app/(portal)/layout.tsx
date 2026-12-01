import { cookies } from "next/headers";
import { requirePageActor } from "@/server/auth/session";
import { cartService } from "@/server/services/cart.service";
import { quoteService } from "@/server/services/quote.service";
import { can, ROLE_LABEL } from "@/domain/roles";
import { AppShell, SIDEBAR_COOKIE } from "@/components/shell/app-shell";
import { buildNav } from "@/components/shell/nav-config";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const actor = await requirePageActor();
  const [cart, pending, cookieStore] = await Promise.all([
    can(actor.role, "cart:manage") ? cartService.get(actor) : Promise.resolve(null),
    can(actor.role, "quote:decide") ? quoteService.listPendingForApproval(actor) : Promise.resolve([]),
    cookies(),
  ]);

  const nav = buildNav(actor.role, {
    cartUnits: cart?.lines.reduce((n, l) => n + l.quantity, 0) ?? 0,
    approvals: pending.filter((q) => q.canDecide && !q.expired).length,
  });

  return (
    <AppShell
      nav={nav}
      cart={cart}
      initialCollapsed={cookieStore.get(SIDEBAR_COOKIE)?.value === "1"}
      user={{ name: actor.name, email: actor.email, roleLabel: ROLE_LABEL[actor.role], department: actor.department }}
    >
      {children}
    </AppShell>
  );
}
