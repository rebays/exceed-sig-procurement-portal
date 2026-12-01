import "server-only";
import type { z } from "zod";
import { db } from "@/db/client";
import { catalogueRepo, type ProductSort } from "@/server/repositories/catalogue.repo";
import { assertCan } from "@/server/authz/policies";
import { BusinessRuleError, ConflictError, NotFoundError } from "@/domain/errors";
import type { categorySchema, ProductInput } from "@/domain/schemas";
import { slugify } from "@/domain/specs";
import { auditService } from "./audit.service";
import type { Actor } from "@/server/auth/session";

export const PRODUCT_PAGE_SIZE = 12;

export type CatalogueQuery = {
  q?: string;
  category?: string;
  sort?: ProductSort;
  page?: number;
  includeInactive?: boolean;
  pageSize?: number;
};

async function uniqueSlug(base: string, exceptId?: string): Promise<string> {
  const root = slugify(base) || "product";
  let candidate = root;
  for (let i = 2; await catalogueRepo.slugTaken(db, candidate, exceptId); i++) candidate = `${root}-${i}`;
  return candidate;
}

export const catalogueService = {
  async listProducts(actor: Actor, query: CatalogueQuery) {
    assertCan(actor, "catalogue:read");
    // Only admins may see deactivated products.
    const includeInactive = Boolean(query.includeInactive) && actor.role === "ADMIN";
    const pageSize = query.pageSize ?? PRODUCT_PAGE_SIZE;
    const page = Math.max(1, query.page ?? 1);
    const { rows, total } = await catalogueRepo.listProducts(db, {
      q: query.q?.trim() || undefined,
      categorySlug: query.category || undefined,
      sort: query.sort,
      includeInactive,
      page,
      pageSize,
    });
    return { rows, total, page, pageSize, pageCount: Math.max(1, Math.ceil(total / pageSize)) };
  },

  async getProductBySlug(actor: Actor, slug: string) {
    assertCan(actor, "catalogue:read");
    const product = await catalogueRepo.findProductBySlug(db, slug);
    if (!product || (!product.isActive && actor.role !== "ADMIN")) throw new NotFoundError("Product");
    const related = await catalogueRepo.findRelated(db, product.categoryId, product.id);
    return { product, related };
  },

  async getProductForEdit(actor: Actor, id: string) {
    assertCan(actor, "catalogue:manage");
    const product = await catalogueRepo.findProductById(db, id);
    if (!product) throw new NotFoundError("Product");
    return product;
  },

  async listCategories(actor: Actor, opts: { withInactiveCounts?: boolean } = {}) {
    assertCan(actor, "catalogue:read");
    return catalogueRepo.listCategoriesWithCounts(db, !opts.withInactiveCounts);
  },

  async saveProduct(actor: Actor, input: ProductInput) {
    assertCan(actor, "catalogue:manage");
    if (await catalogueRepo.skuTaken(db, input.sku, input.id)) {
      throw new ConflictError(`SKU ${input.sku} is already used by another product.`);
    }
    if (!(await catalogueRepo.findCategoryById(db, input.categoryId))) throw new NotFoundError("Category");

    const data = {
      sku: input.sku,
      name: input.name,
      brand: input.brand,
      categoryId: input.categoryId,
      shortDescription: input.shortDescription ?? null,
      description: input.description ?? null,
      specs: input.specs,
      imageUrl: input.imageUrl ?? null,
      supplierUrl: input.supplierUrl ?? null,
      unitPriceCents: input.price,
      availability: input.availability,
      isActive: input.isActive,
    };

    return db.transaction(async (tx) => {
      if (input.id) {
        const before = await catalogueRepo.findProductById(tx, input.id);
        if (!before) throw new NotFoundError("Product");
        const slug = before.name === input.name ? before.slug : await uniqueSlug(input.name, input.id);
        const product = await catalogueRepo.updateProduct(tx, input.id, { ...data, slug });
        await auditService.record(tx, actor, "product.update", "product", product.id, {
          sku: product.sku,
          ...(before.unitPriceCents !== product.unitPriceCents && {
            priceChange: { from: before.unitPriceCents, to: product.unitPriceCents },
          }),
        });
        return product;
      }
      const product = await catalogueRepo.insertProduct(tx, { ...data, slug: await uniqueSlug(input.name) });
      await auditService.record(tx, actor, "product.create", "product", product.id, { sku: product.sku });
      return product;
    });
  },

  async setProductActive(actor: Actor, id: string, active: boolean) {
    assertCan(actor, "catalogue:manage");
    return db.transaction(async (tx) => {
      const product = await catalogueRepo.updateProduct(tx, id, { isActive: active });
      if (!product) throw new NotFoundError("Product");
      await auditService.record(tx, actor, active ? "product.activate" : "product.deactivate", "product", id, {
        sku: product.sku,
      });
      return product;
    });
  },

  async saveCategory(actor: Actor, input: z.output<typeof categorySchema>) {
    assertCan(actor, "catalogue:manage");
    const data = {
      name: input.name,
      slug: slugify(input.name),
      description: input.description ?? null,
      sortOrder: input.sortOrder,
    };
    return db.transaction(async (tx) => {
      try {
        const category = input.id
          ? await catalogueRepo.updateCategory(tx, input.id, data)
          : await catalogueRepo.insertCategory(tx, data);
        if (!category) throw new NotFoundError("Category");
        await auditService.record(tx, actor, input.id ? "category.update" : "category.create", "category", category.id, {
          name: category.name,
        });
        return category;
      } catch (e) {
        if (isUniqueViolation(e)) throw new ConflictError("A category with this name already exists.");
        throw e;
      }
    });
  },

  async deleteCategory(actor: Actor, id: string) {
    assertCan(actor, "catalogue:manage");
    const n = await catalogueRepo.countProductsInCategory(db, id);
    if (n > 0) throw new BusinessRuleError(`This category still has ${n} product(s). Move or remove them first.`);
    await db.transaction(async (tx) => {
      await catalogueRepo.deleteCategory(tx, id);
      await auditService.record(tx, actor, "category.delete", "category", id);
    });
  },
};

export function isUniqueViolation(e: unknown): boolean {
  const err = e as { code?: string; cause?: { code?: string } };
  return err?.code === "23505" || err?.cause?.code === "23505";
}
