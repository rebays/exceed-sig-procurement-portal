"use client";

import Link from "next/link";
import { useTheme } from "next-themes";
import { ChevronsUpDown, KeyRound, LogOut, Monitor, Moon, Sun } from "lucide-react";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "@/components/ui/menu";
import { logoutAction } from "@/server/actions/auth.actions";
import { cn } from "@/lib/utils";

export type ShellUser = { name: string; email: string; roleLabel: string; department: string | null };

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function UserMenu({ user, collapsed = false }: { user: ShellUser; collapsed?: boolean }) {
  const { theme, setTheme } = useTheme();
  return (
    <Menu>
      <MenuTrigger
        className={cn(
          "flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-surface-muted data-[state=open]:bg-surface-muted",
          collapsed && "justify-center",
        )}
        aria-label={`Account menu for ${user.name}`}
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-navy to-brand-green text-xs font-semibold text-white">
          {initials(user.name)}
        </span>
        {!collapsed && (
          <>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-sm font-medium">{user.name}</span>
              <span className="block truncate text-xs text-muted">{user.roleLabel}</span>
            </span>
            <ChevronsUpDown className="size-4 text-muted" aria-hidden />
          </>
        )}
      </MenuTrigger>
      <MenuContent side={collapsed ? "right" : "top"} align={collapsed ? "end" : "start"} className="w-64">
        <div className="px-2.5 py-2">
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="truncate text-xs text-muted">{user.email}</p>
          {user.department && <p className="truncate text-xs text-muted">{user.department}</p>}
        </div>
        <MenuSeparator />
        <MenuLabel>Theme</MenuLabel>
        {/* Radix radio items: reachable with arrow keys like the rest of the menu. */}
        <MenuRadioGroup value={theme ?? "system"} onValueChange={setTheme}>
          <MenuRadioItem value="light">
            <Sun aria-hidden /> Light
          </MenuRadioItem>
          <MenuRadioItem value="dark">
            <Moon aria-hidden /> Dark
          </MenuRadioItem>
          <MenuRadioItem value="system">
            <Monitor aria-hidden /> System
          </MenuRadioItem>
        </MenuRadioGroup>
        <MenuSeparator />
        <MenuItem asChild>
          <Link href="/change-password">
            <KeyRound aria-hidden /> Change password
          </Link>
        </MenuItem>
        <MenuItem danger onSelect={() => void logoutAction()}>
          <LogOut aria-hidden /> Sign out
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}
