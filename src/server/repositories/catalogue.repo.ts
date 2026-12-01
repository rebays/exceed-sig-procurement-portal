import "server-only";
import { and, asc, count, desc, eq, ilike, inArray, ne, or, type SQL } from "drizzle-orm";
import type { DbOrTx } from "@/db/client";
import { categories, products } from "@/db/schema";
import { containsPattern } from "./like";

export type NewProduct = typeof products.$inferInsert;
export type NewCategory = typeof categories.$inferInsert;

export type ProductSort = "name" | "price_asc" | "price_desc" | "newest";

export type ProductFilter = {
  q?: string;
  categorySlug?: string;
  includeInactive?: boolean;
  sort?: ProductSort;
  page: number;
  pageSize: number;
};

const SORTS: Record<ProductSort, SQL[]> = {
  name: [asc(products.name)],
  price_asc: [asc(products.unitPriceCents), asc(products.name)],
  price_desc: [desc(products.unitPriceCents), asc(products.name)],
  newest: [desc(products.createdAt), asc(products.name)],
};

export const catalogueRepo = {
  async listProducts(db: DbOrTx, f: ProductFilter) {
    const conditions: SQL[] = [];
    if (!f.includeInactive) conditions.push(eq(products.isActive, true));
    if (f.categorySlug) conditions.push(eq(categories.slug, f.categorySlug));
    if (f.q) {
      const term = containsPattern(f.q);
      conditions.push(
        or(
          ilike(products.name, term),
          ilike(products.brand, term),
          ilike(products.sku, term),
          ilike(products.shortDescription, term),
        )!,
      );
    }
    const where = conditions.length ? and(...conditions) : undefined;

    const [rows, [{ total }]] = await Promise.all([
      db
        .select({ product: products, category: { name: categories.name, slug: categories.slug } })
        .from(products)
        .innerJoin(categories, eq(products.categoryId, categories.id))
        .where(where)
        .orderBy(...SORTS[f.sort ?? "name"])
        .limit(f.pageSize)
        .offset((f.page - 1) * f.pageSize),
      db
        .select({ total: count() })
        .from(products)
        .innerJoin(categories, eq(products.categoryId, categories.id))
        .where(where),
    ]);
    return { rows: rows.map((r) => ({ ...r.product, category: r.category })), total };
  },

  findProductBySlug(db: DbOrTx, slug: string) {
    return db.query.products.findFirst({ where: eq(products.slug, slug), with: { category: true } });
  },

  findProductById(db: DbOrTx, id: string) {
    return db.query.products.findFirst({ where: eq(products.id, id), with: { category: true } });
  },

  findProductsByIds(db: DbOrTx, ids: string[]) {
    if (ids.length === 0) return Promise.resolve([]);
    return db.select().from(products).where(inArray(products.id, ids));
  },

  findProductsBySkus(db: DbOrTx, skus: string[]) {
    if (skus.length === 0) return Promise.resolve([]);
    return db.select().from(products).where(inArray(products.sku, skus));
  },

  findRelated(db: DbOrTx, categoryId: string, excludeId: string, limit = 4) {
    return db
      .select()
      .from(products)
      .where(and(eq(products.categoryId, categoryId), ne(products.id, excludeId), eq(products.isActive, true)))
      .orderBy(asc(products.unitPriceCents))
      .limit(limit);
  },

  async insertProduct(db: DbOrTx, data: NewProduct) {
    const [row] = await db.insert(products).values(data).returning();
    return row;
  },

  async updateProduct(db: DbOrTx, id: string, data: Partial<NewProduct>) {
    const [row] = await db.update(products).set(data).where(eq(products.id, id)).returning();
    return row;
  },

  async slugTaken(db: DbOrTx, slug: string, exceptId?: string) {
    const row = await db.query.products.findFirst({ where: eq(products.slug, slug), columns: { id: true } });
    return Boolean(row && row.id !== exceptId);
  },

  async skuTaken(db: DbOrTx, sku: string, exceptId?: string) {
    const row = await db.query.products.findFirst({ where: eq(products.sku, sku), columns: { id: true } });
    return Boolean(row && row.id !== exceptId);
  },

  listCategoriesWithCounts(db: DbOrTx, activeProductsOnly = true) {
    const join = activeProductsOnly
      ? and(eq(products.categoryId, categories.id), eq(products.isActive, true))
      : eq(products.categoryId, categories.id);
    return db
      .select({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
        description: categories.description,
        sortOrder: categories.sortOrder,
        productCount: count(products.id),
      })
      .from(categories)
      .leftJoin(products, join)
      .groupBy(categories.id)
      .orderBy(asc(categories.sortOrder), asc(categories.name));
  },

  listCategories(db: DbOrTx) {
    return db.query.categories.findMany({ orderBy: [asc(categories.sortOrder), asc(categories.name)] });
  },

  findCategoryById(db: DbOrTx, id: string) {
    return db.query.categories.findFirst({ where: eq(categories.id, id) });
  },

  async insertCategory(db: DbOrTx, data: NewCategory) {
    const [row] = await db.insert(categories).values(data).returning();
    return row;
  },

  async updateCategory(db: DbOrTx, id: string, data: Partial<NewCategory>) {
    const [row] = await db.update(categories).set(data).where(eq(categories.id, id)).returning();
    return row;
  },

  async countProductsInCategory(db: DbOrTx, categoryId: string) {
    const [{ n }] = await db.select({ n: count() }).from(products).where(eq(products.categoryId, categoryId));
    return n;
  },

  async deleteCategory(db: DbOrTx, id: string) {
    await db.delete(categories).where(eq(categories.id, id));
  },
};
