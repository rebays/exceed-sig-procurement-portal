"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { Tooltip } from "@/components/ui/menu";
import { CountBadge } from "@/components/ui";
import { cn } from "@/lib/utils";
import { NAV_ICONS } from "./icons";
import { isActivePath, type NavGroup, type NavItem } from "./nav-config";


function NavLink({
  item,
  collapsed,
  onCart,
  onNavigate,
}: {
  item: NavItem;
  collapsed: boolean;
  onCart?: () => void;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const Icon = NAV_ICONS[item.icon];
  const active = isActivePath(pathname, item.href);
  const cls = cn(
    "group relative flex h-10 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
    active ? "bg-primary text-primary-foreground shadow-sm" : "text-muted hover:bg-surface-muted hover:text-foreground",
    collapsed && "justify-center px-0",
  );
  const srBadge = item.badge ? <span className="sr-only">({item.badge})</span> : null;
  const content = (
    <>
      <Icon className="size-[18px] shrink-0" aria-hidden />
      <span className={cn("truncate", collapsed && "sr-only")}>{item.label}</span>
      {srBadge}
      {collapsed ? (
        <CountBadge count={item.badge ?? 0} size="sm" max={9} className="absolute right-1.5 top-1.5" />
      ) : (
        <CountBadge count={item.badge ?? 0} className="ml-auto" />
      )}
    </>
  );

  const el =
    item.action === "cart" && onCart ? (
      <button type="button" className={cls} onClick={onCart} aria-haspopup="dialog">
        {content}
      </button>
    ) : (
      <Link href={item.href} className={cls} aria-current={active ? "page" : undefined} onClick={onNavigate}>
        {content}
      </Link>
    );
  return (
    <Tooltip content={item.label} disabled={!collapsed}>
      {el}
    </Tooltip>
  );
}

export function SidebarNav({
  groups,
  collapsed = false,
  onCart,
  onNavigate,
}: {
  groups: NavGroup[];
  collapsed?: boolean;
  onCart?: () => void;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const [closed, setClosed] = useState<Record<string, boolean>>({});

  return (
    <nav aria-label="Main" className="space-y-5">
      {groups.map((group) => {
        const containsActive = group.items.some((i) => isActivePath(pathname, i.href));
        const isOpen = !group.collapsible || containsActive || !closed[group.id];
        return (
          <div key={group.id}>
            {collapsed ? (
              <div className="mx-auto mb-2 h-px w-6 bg-sidebar-border" aria-hidden />
            ) : group.collapsible ? (
              <button
                type="button"
                onClick={() => setClosed((c) => ({ ...c, [group.id]: isOpen }))}
                className="mb-1.5 flex w-full items-center justify-between px-3 text-[11px] font-semibold uppercase tracking-wider text-muted hover:text-foreground"
                aria-expanded={isOpen}
              >
                {group.label}
                <ChevronDown className={cn("size-3.5 transition-transform", !isOpen && "-rotate-90")} aria-hidden />
              </button>
            ) : (
              <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">{group.label}</p>
            )}
            {(isOpen || collapsed) && (
              <ul className="space-y-1">
                {group.items.map((item) => (
                  <li key={item.href}>
                    <NavLink item={item} collapsed={collapsed} onCart={onCart} onNavigate={onNavigate} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </nav>
  );
}
