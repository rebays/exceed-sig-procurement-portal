"use server";

import { z } from "zod";
import { addToCartSchema, cartItemSchema } from "@/domain/schemas";
import { cartService } from "@/server/services/cart.service";
import { createFormAction } from "./kit";

export const addToCartAction = createFormAction(
  addToCartSchema,
  (actor, input) => cartService.add(actor, input.productId, input.quantity),
  { permission: "cart:manage", success: (r) => `${r.name} added to cart.` },
);

export const updateCartQuantityAction = createFormAction(
  cartItemSchema,
  async (actor, input) => {
    await cartService.setQuantity(actor, input.productId, input.quantity);
    return null;
  },
  { permission: "cart:manage" },
);

export const removeFromCartAction = createFormAction(
  z.object({ productId: z.uuid() }),
  async (actor, input) => {
    await cartService.remove(actor, input.productId);
    return null;
  },
  { permission: "cart:manage" },
);

export const clearCartAction = createFormAction(
  z.object({}),
  async (actor) => {
    await cartService.clear(actor);
    return null;
  },
  { permission: "cart:manage", success: "Cart cleared." },
);
