"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { ThemeProvider, useTheme } from "next-themes";
import { Toaster, toast } from "sonner";
import { Tooltip } from "radix-ui";

export const FLASH_COOKIE = "flash";

/**
 * Shows a toast carried across a redirect. Server actions that redirect can't
 * return a result to the client, so kit.ts stores the message in a short-lived
 * cookie which we read (and clear) after navigation.
 */
function FlashToaster() {
  const pathname = usePathname();
  useEffect(() => {
    const match = document.cookie.split("; ").find((c) => c.startsWith(`${FLASH_COOKIE}=`));
    if (!match) return;
    document.cookie = `${FLASH_COOKIE}=; Max-Age=0; path=/`;
    try {
      const { type, message } = JSON.parse(decodeURIComponent(match.slice(FLASH_COOKIE.length + 1))) as {
        type: "success" | "error";
        message: string;
      };
      if (message) (type === "error" ? toast.error : toast.success)(message);
    } catch {
      /* ignore malformed cookie */
    }
  }, [pathname]);
  return null;
}

function ThemedToaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      position="top-center"
      richColors
      closeButton
      toastOptions={{ className: "font-sans" }}
    />
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <Tooltip.Provider delayDuration={200}>
        {children}
        <ThemedToaster />
        <FlashToaster />
      </Tooltip.Provider>
    </ThemeProvider>
  );
}
