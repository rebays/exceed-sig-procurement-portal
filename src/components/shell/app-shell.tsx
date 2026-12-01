"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Menu as MenuIcon, PanelLeftClose, PanelLeftOpen, Search, ShoppingCart } from "lucide-react";
import type { CartView } from "@/server/services/cart.service";
import { BrandMark } from "@/components/brand";
import { CountBadge, Kbd } from "@/components/ui";
import { Sheet } from "@/components/ui/sheet";
import { Tooltip } from "@/components/ui/menu";
import { CartProvider, useCart } from "@/components/cart/cart-provider";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { cn } from "@/lib/utils";
import { SidebarNav } from "./sidebar-nav";
import { UserMenu, type ShellUser } from "./user-menu";
import { ThemeToggle } from "./theme-toggle";
import type { NavGroup } from "./nav-config";

// The palette (cmdk) isn't needed for first paint.
const CommandPalette = dynamic(() => import("./command-palette").then((m) => m.CommandPalette), { ssr: false });

export const SIDEBAR_COOKIE = "sidebar_collapsed";

function SearchButton({ onClick, compact }: { onClick: () => void; compact?: boolean }) {
  return compact ? (
    <button
      type="button"
      onClick={onClick}
      className="flex size-9 items-center justify-center rounded-lg text-muted hover:bg-surface-muted hover:text-foreground"
      aria-label="Search (Ctrl+K)"
    >
      <Search className="size-[18px]" />
    </button>
  ) : (
    <button
      type="button"
      onClick={onClick}
      className="flex h-10 w-full max-w-md items-center gap-2 rounded-xl border border-border bg-surface px-3 text-sm text-muted shadow-sm transition-colors hover:border-border-strong hover:text-foreground"
    >
      <Search className="size-4" aria-hidden />
      <span className="flex-1 text-left">Search products, quotes, orders…</span>
      <Kbd>Ctrl K</Kbd>
    </button>
  );
}

function CartButton() {
  const { cart, openCart } = useCart();
  if (!cart) return null;
  const count = cart.lines.reduce((n, l) => n + l.quantity, 0);
  return (
    <button
      type="button"
      onClick={openCart}
      className="relative flex h-10 items-center gap-2 rounded-xl bg-primary px-3 text-sm font-medium text-primary-foreground shadow-sm transition hover:bg-primary-hover"
      aria-label={`Open cart, ${count} item${count === 1 ? "" : "s"}`}
      aria-haspopup="dialog"
    >
      <ShoppingCart className="size-4" aria-hidden />
      <span className="hidden sm:inline">Cart</span>
      <CountBadge count={count} />
    </button>
  );
}

function ShellInner({
  nav,
  user,
  initialCollapsed,
  children,
}: {
  nav: NavGroup[];
  user: ShellUser;
  initialCollapsed: boolean;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const { cart, openCart } = useCart();
  const onCart = cart ? openCart : undefined;

  function toggleCollapsed() {
    const next = !collapsed;
    setCollapsed(next);
    document.cookie = `${SIDEBAR_COOKIE}=${next ? "1" : "0"}; path=/; max-age=31536000; samesite=lax`;
  }

  // Ctrl/⌘+K opens the command palette from anywhere.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="min-h-screen">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>

      {/* Floating sidebar (desktop) */}
      <aside
        className={cn(
          "no-print fixed inset-y-3 left-3 z-40 hidden flex-col rounded-2xl border border-sidebar-border bg-sidebar shadow-float transition-[width] duration-200 lg:flex",
          collapsed ? "w-[4.5rem]" : "w-64",
        )}
      >
        <div className={cn("flex items-center gap-2 px-3 pb-2 pt-4", collapsed ? "flex-col" : "justify-between")}>
          <Link href="/" aria-label="Dashboard" className="min-w-0">
            <BrandMark compact={collapsed} />
          </Link>
          <Tooltip content={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
            <button
              type="button"
              onClick={toggleCollapsed}
              className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-surface-muted hover:text-foreground"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!collapsed}
            >
              {collapsed ? <PanelLeftOpen className="size-[18px]" /> : <PanelLeftClose className="size-[18px]" />}
            </button>
          </Tooltip>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
          <SidebarNav groups={nav} collapsed={collapsed} onCart={onCart} />
        </div>
        <div className="border-t border-sidebar-border p-2">
          <UserMenu user={user} collapsed={collapsed} />
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="no-print sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-surface/85 px-3 py-2 backdrop-blur-md lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex size-9 items-center justify-center rounded-lg hover:bg-surface-muted"
          aria-label="Open menu"
        >
          <MenuIcon className="size-5" />
        </button>
        <Link href="/" className="min-w-0 flex-1" aria-label="Dashboard">
          <BrandMark />
        </Link>
        <SearchButton compact onClick={() => setPaletteOpen(true)} />
        <CartButton />
      </header>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen} side="left" title="Menu" className="w-[min(100vw-1rem,20rem)]">
        <div className="flex h-full flex-col">
          <div className="flex-1 px-3 py-4">
            <SidebarNav
              groups={nav}
              onNavigate={() => setMobileOpen(false)}
              onCart={
                onCart &&
                (() => {
                  setMobileOpen(false);
                  onCart();
                })
              }
            />
          </div>
          <div className="border-t border-border p-2">
            <UserMenu user={user} />
          </div>
        </div>
      </Sheet>

      <div className={cn("transition-[padding] duration-200", collapsed ? "lg:pl-[6rem]" : "lg:pl-[17.5rem]")}>
        {/* Desktop toolbar */}
        <div className="no-print sticky top-0 z-30 hidden items-center gap-3 bg-background/80 px-6 py-3 backdrop-blur-md lg:flex xl:px-8">
          <SearchButton onClick={() => setPaletteOpen(true)} />
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <CartButton />
          </div>
        </div>
        <main id="main" className="mx-auto w-full max-w-[90rem] px-4 pb-10 pt-4 sm:px-6 lg:pt-2 xl:px-8">
          {children}
        </main>
        <footer className="no-print mx-auto flex max-w-[90rem] flex-wrap justify-between gap-2 px-4 pb-6 text-xs text-muted sm:px-6 xl:px-8">
          <span>Exceed Enterprise Limited · ICT e-Catalogue for SIG ICT Services Department</span>
          <span>Supplied through Harvey Norman · Prices in SBD</span>
        </footer>
      </div>

      <CartDrawer />
      {/* Remount on each open so the query starts empty. */}
      <CommandPalette key={paletteOpen ? "open" : "closed"} open={paletteOpen} onOpenChange={setPaletteOpen} nav={nav} onOpenCart={onCart} />
    </div>
  );
}

/** Client shell: floating sidebar, mobile menu, toolbar, cart drawer and command palette. */
export function AppShell({
  cart,
  ...props
}: {
  nav: NavGroup[];
  user: ShellUser;
  initialCollapsed: boolean;
  cart: CartView | null;
  children: React.ReactNode;
}) {
  return (
    <CartProvider cart={cart}>
      <ShellInner {...props} />
    </CartProvider>
  );
}
