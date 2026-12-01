import "server-only";
import { db, type DbOrTx } from "@/db/client";
import { cartRepo } from "@/server/repositories/cart.repo";
import { catalogueRepo } from "@/server/repositories/catalogue.repo";
import { assertCan } from "@/server/authz/policies";
import { computeTotals, type Totals } from "@/domain/pricing";
import { BusinessRuleError, NotFoundError } from "@/domain/errors";
import { settingsService } from "./settings.service";
import type { Actor } from "@/server/auth/session";

export type CartLine = {
  productId: string;
  slug: string;
  sku: string;
  name: string;
  brand: string;
  categoryName: string;
  imageUrl: string | null;
  availability: string;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
  /** Deactivated products can't be quoted; the officer must remove them. */
  unavailable: boolean;
};

export type CartView = { lines: CartLine[]; totals: Totals; gstBps: number; hasUnavailable: boolean };

/** Builds the cart with live catalogue prices. Used by the cart page and quote generation. */
export async function loadCart(tx: DbOrTx, userId: string, gstBps: number): Promise<CartView> {
  const rows = await cartRepo.listForUser(tx, userId);
  const lines: CartLine[] = rows.map((r) => ({
    productId: r.productId,
    slug: r.product.slug,
    sku: r.product.sku,
    name: r.product.name,
    brand: r.product.brand,
    categoryName: r.categoryName,
    imageUrl: r.product.imageUrl,
    availability: r.product.availability,
    unitPriceCents: r.product.unitPriceCents,
    quantity: r.quantity,
    lineTotalCents: r.product.unitPriceCents * r.quantity,
    unavailable: !r.product.isActive,
  }));
  const priced = lines.filter((l) => !l.unavailable);
  return {
    lines,
    totals: computeTotals(priced, gstBps),
    gstBps,
    hasUnavailable: lines.some((l) => l.unavailable),
  };
}

export const cartService = {
  async get(actor: Actor): Promise<CartView> {
    assertCan(actor, "cart:manage");
    const { gstBps } = await settingsService.get();
    return loadCart(db, actor.id, gstBps);
  },

  async count(actor: Actor): Promise<number> {
    if (actor.role === "ADMIN") return 0;
    return cartRepo.countUnits(db, actor.id);
  },

  async add(actor: Actor, productId: string, quantity: number) {
    assertCan(actor, "cart:manage");
    const product = await catalogueRepo.findProductById(db, productId);
    if (!product || !product.isActive) throw new NotFoundError("Product");
    if (product.availability === "OUT_OF_STOCK") {
      throw new BusinessRuleError(`${product.name} is currently out of stock at the supplier.`);
    }
    await cartRepo.add(db, actor.id, productId, quantity);
    return { name: product.name };
  },

  /** Quantity 0 removes the line. */
  async setQuantity(actor: Actor, productId: string, quantity: number) {
    assertCan(actor, "cart:manage");
    if (quantity === 0) return cartRepo.remove(db, actor.id, productId);
    await cartRepo.setQuantity(db, actor.id, productId, quantity);
  },

  async remove(actor: Actor, productId: string) {
    assertCan(actor, "cart:manage");
    await cartRepo.remove(db, actor.id, productId);
  },

  async clear(actor: Actor) {
    assertCan(actor, "cart:manage");
    await cartRepo.clear(db, actor.id);
  },
};
