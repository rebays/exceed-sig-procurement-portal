"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export type NavItem = { href: string; label: string; badge?: number };

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function NavLinks({ items, variant = "top" }: { items: NavItem[]; variant?: "top" | "side" }) {
  const pathname = usePathname();
  return (
    <>
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex items-center gap-2 rounded-md text-sm font-medium transition-colors",
              variant === "top" && "px-3 py-2",
              variant === "top" && (active ? "bg-white/15 text-white" : "text-white/80 hover:bg-white/10 hover:text-white"),
              variant === "side" && "w-full px-3 py-2",
              variant === "side" && (active ? "bg-primary-soft text-primary" : "text-foreground hover:bg-surface-muted"),
            )}
          >
            {item.label}
            {item.badge ? (
              <span className="rounded-full bg-gold px-1.5 py-px text-xs font-semibold text-primary">{item.badge}</span>
            ) : null}
          </Link>
        );
      })}
    </>
  );
}
