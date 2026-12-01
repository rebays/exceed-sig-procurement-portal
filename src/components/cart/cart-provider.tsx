"use client";

import { createContext, use, useCallback, useState } from "react";
import { usePathname } from "next/navigation";
import type { CartView } from "@/server/services/cart.service";

type CartContextValue = {
  /** Server-rendered cart (null for roles without a cart). Refreshed on every action via layout revalidation. */
  cart: CartView | null;
  open: boolean;
  setOpen: (open: boolean) => void;
  openCart: () => void;
  /** Number of cart lines with quantity edits not yet saved on the server. */
  unsavedEdits: number;
  trackUnsaved: (delta: 1 | -1) => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ cart, children }: { cart: CartView | null; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [unsavedEdits, setUnsavedEdits] = useState(0);
  const pathname = usePathname();
  const [lastPath, setLastPath] = useState(pathname);

  // Close after navigation (e.g. the quote form redirects to the new quote).
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  const trackUnsaved = useCallback((delta: 1 | -1) => setUnsavedEdits((n) => Math.max(0, n + delta)), []);

  return (
    <CartContext
      value={{ cart, open, setOpen, openCart: () => cart && setOpen(true), unsavedEdits, trackUnsaved }}
    >
      {children}
    </CartContext>
  );
}

export function useCart(): CartContextValue {
  const ctx = use(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
