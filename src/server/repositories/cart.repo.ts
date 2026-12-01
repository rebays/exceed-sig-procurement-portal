import "server-only";
import { and, asc, eq, sql, sum } from "drizzle-orm";
import type { DbOrTx } from "@/db/client";
import { cartItems, categories, products } from "@/db/schema";

export const cartRepo = {
  listForUser(db: DbOrTx, userId: string) {
    return db
      .select({
        productId: cartItems.productId,
        quantity: cartItems.quantity,
        product: products,
        categoryName: categories.name,
      })
      .from(cartItems)
      .innerJoin(products, eq(cartItems.productId, products.id))
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(eq(cartItems.userId, userId))
      .orderBy(asc(cartItems.addedAt));
  },

  /** Adds quantity to an existing line (capped at 999) or inserts a new one. */
  async add(db: DbOrTx, userId: string, productId: string, quantity: number) {
    await db
      .insert(cartItems)
      .values({ userId, productId, quantity })
      .onConflictDoUpdate({
        target: [cartItems.userId, cartItems.productId],
        set: { quantity: sql`least(${cartItems.quantity} + ${quantity}, 999)` },
      });
  },

  async setQuantity(db: DbOrTx, userId: string, productId: string, quantity: number) {
    await db
      .update(cartItems)
      .set({ quantity })
      .where(and(eq(cartItems.userId, userId), eq(cartItems.productId, productId)));
  },

  async remove(db: DbOrTx, userId: string, productId: string) {
    await db.delete(cartItems).where(and(eq(cartItems.userId, userId), eq(cartItems.productId, productId)));
  },

  async clear(db: DbOrTx, userId: string) {
    await db.delete(cartItems).where(eq(cartItems.userId, userId));
  },

  async countUnits(db: DbOrTx, userId: string) {
    const [row] = await db.select({ n: sum(cartItems.quantity) }).from(cartItems).where(eq(cartItems.userId, userId));
    return Number(row?.n ?? 0);
  },
};
