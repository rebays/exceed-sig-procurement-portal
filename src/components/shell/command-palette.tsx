"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import { useTheme } from "next-themes";
import { FileText, KeyRound, Loader2, Moon, Package, Search, ShoppingCart, Sun, Truck } from "lucide-react";
import type { SearchResults } from "@/server/services/search.service";
import { NAV_ICONS } from "./icons";
import type { NavGroup } from "./nav-config";

const EMPTY: SearchResults = { products: [], quotes: [], orders: [] };

const RESULT_GROUPS = [
  { key: "products", heading: "Products", icon: Package },
  { key: "quotes", heading: "Quotes", icon: FileText },
  { key: "orders", heading: "Orders", icon: Truck },
] as const satisfies readonly { key: keyof SearchResults; heading: string; icon: unknown }[];

const itemCls =
  "flex cursor-pointer select-none items-center gap-3 rounded-lg px-3 py-2 text-sm outline-none data-[selected=true]:bg-primary-soft data-[selected=true]:text-primary [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted data-[selected=true]:[&_svg]:text-primary";
const groupCls =
  "px-1 py-1 [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted";

/**
 * Ctrl/⌘+K palette: jump to any page, run quick actions, or search products,
 * quotes and orders (server-side, role-scoped, cancelled as you type).
 */
export function CommandPalette({
  open,
  onOpenChange,
  nav,
  onOpenCart,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  nav: NavGroup[];
  onOpenCart?: () => void;
}) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults>(EMPTY);
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const q = query.trim();
  const searching = q.length >= 2;

  // Debounced, abortable server search.
  useEffect(() => {
    abortRef.current?.abort();
    if (q.length < 2) return;
    const controller = new AbortController();
    abortRef.current = controller;
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: controller.signal });
        if (res.ok) setResults((await res.json()) as SearchResults);
      } catch {
        /* aborted or offline */
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 200);
    return () => {
      clearTimeout(t);
      controller.abort();
    };
  }, [q]);

  const pages = useMemo(() => nav.flatMap((g) => g.items.filter((i) => i.action !== "cart")), [nav]);
  const hasCart = nav.some((g) => g.items.some((i) => i.action === "cart"));

  function run(fn: () => void) {
    onOpenChange(false);
    fn();
  }

  return (
    <Command.Dialog
      open={open}
      onOpenChange={onOpenChange}
      label="Search and commands"
      shouldFilter={!searching}
      overlayClassName="fixed inset-0 z-50 bg-overlay backdrop-blur-[2px] animate-fade-in"
      contentClassName="fixed left-1/2 top-[12vh] z-50 w-[min(100vw-1.5rem,40rem)] -translate-x-1/2 overflow-hidden rounded-2xl border border-border bg-surface-raised text-foreground shadow-float animate-pop-in"
    >
      <div className="flex items-center gap-3 border-b border-border px-4">
        {searching && loading ? <Loader2 className="size-4 animate-spin text-muted" aria-hidden /> : <Search className="size-4 text-muted" aria-hidden />}
        <Command.Input
          value={query}
          onValueChange={setQuery}
          placeholder="Search products, quotes, orders… or jump to a page"
          className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted focus-visible:outline-none"
        />
      </div>
      <Command.List className="max-h-[min(60vh,26rem)] overflow-y-auto p-1">
        <Command.Empty className="px-4 py-8 text-center text-sm text-muted">
          {searching && loading ? "Searching…" : "No results."}
        </Command.Empty>

        {searching &&
          RESULT_GROUPS.map(({ key, heading, icon: Icon }) =>
            results[key].length > 0 ? (
              <Command.Group key={key} heading={heading} className={groupCls}>
                {results[key].map((hit) => (
                  <Command.Item
                    key={hit.id}
                    value={`${key}-${hit.id}`}
                    onSelect={() => run(() => router.push(hit.href))}
                    className={itemCls}
                  >
                    <Icon aria-hidden />
                    <span className="flex-1 truncate">{hit.label}</span>
                    <span className="text-xs text-muted">{hit.sublabel}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            ) : null,
          )}

        {!searching && (
          <>
            <Command.Group heading="Go to" className={groupCls}>
              {pages.map((p) => {
                const Icon = NAV_ICONS[p.icon];
                return (
                  <Command.Item key={p.href} value={`page ${p.label}`} onSelect={() => run(() => router.push(p.href))} className={itemCls}>
                    <Icon aria-hidden />
                    {p.label}
                  </Command.Item>
                );
              })}
            </Command.Group>
            <Command.Group heading="Actions" className={groupCls}>
              {hasCart && onOpenCart && (
                <Command.Item value="action open cart" onSelect={() => run(onOpenCart)} className={itemCls}>
                  <ShoppingCart aria-hidden /> Open cart
                </Command.Item>
              )}
              <Command.Item
                value="action toggle theme dark light"
                onSelect={() => run(() => setTheme(resolvedTheme === "dark" ? "light" : "dark"))}
                className={itemCls}
              >
                {resolvedTheme === "dark" ? <Sun aria-hidden /> : <Moon aria-hidden />}
                Switch to {resolvedTheme === "dark" ? "light" : "dark"} mode
              </Command.Item>
              <Command.Item value="action change password" onSelect={() => run(() => router.push("/change-password"))} className={itemCls}>
                <KeyRound aria-hidden /> Change password
              </Command.Item>
            </Command.Group>
          </>
        )}
      </Command.List>
      <div className="flex items-center justify-between border-t border-border px-4 py-2 text-xs text-muted">
        <span>↑↓ to navigate · Enter to open · Esc to close</span>
        <span>Search needs 2+ characters</span>
      </div>
    </Command.Dialog>
  );
}
