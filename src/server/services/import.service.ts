import "server-only";
import { db } from "@/db/client";
import { catalogueRepo } from "@/server/repositories/catalogue.repo";
import { assertCan } from "@/server/authz/policies";
import { ValidationError } from "@/domain/errors";
import { slugify } from "@/domain/specs";
import { parseProductCsv, type CsvParseResult } from "@/lib/csv";
import { auditService } from "./audit.service";
import type { Actor } from "@/server/auth/session";

export const MAX_IMPORT_BYTES = 1_000_000;

export type ImportSummary = { created: number; updated: number; categoriesCreated: string[] };

/**
 * CSV product import: validates every row first and only writes if the whole
 * file is valid (all-or-nothing, in one transaction). Rows are upserted by SKU.
 */
export const importService = {
  preview(actor: Actor, csvText: string): CsvParseResult {
    assertCan(actor, "catalogue:manage");
    if (csvText.length > MAX_IMPORT_BYTES) throw new ValidationError("File is larger than 1 MB.");
    return parseProductCsv(csvText);
  },

  async commit(actor: Actor, csvText: string): Promise<ImportSummary> {
    const parsed = this.preview(actor, csvText);
    if (parsed.errors.length > 0) {
      throw new ValidationError(`The file has ${parsed.errors.length} invalid row(s). Fix them and try again.`);
    }
    if (parsed.rows.length === 0) throw new ValidationError("The file contains no product rows.");

    return db.transaction(async (tx) => {
      const categories = await catalogueRepo.listCategories(tx);
      const byName = new Map(categories.map((c) => [c.name.toLowerCase(), c.id]));
      const categoriesCreated: string[] = [];

      for (const row of parsed.rows) {
        const key = row.category.toLowerCase();
        if (!byName.has(key)) {
          const cat = await catalogueRepo.insertCategory(tx, {
            name: row.category,
            slug: slugify(row.category),
            sortOrder: 100,
          });
          byName.set(key, cat.id);
          categoriesCreated.push(cat.name);
        }
      }

      const existing = await catalogueRepo.findProductsBySkus(tx, parsed.rows.map((r) => r.sku));
      const existingBySku = new Map(existing.map((p) => [p.sku, p]));
      let created = 0;
      let updated = 0;

      for (const row of parsed.rows) {
        const data = {
          sku: row.sku,
          name: row.name,
          brand: row.brand,
          categoryId: byName.get(row.category.toLowerCase())!,
          unitPriceCents: row.price,
          shortDescription: row.short_description ?? null,
          description: row.description ?? null,
          specs: row.specs,
          imageUrl: row.image_url ?? null,
          supplierUrl: row.supplier_url ?? null,
          availability: row.availability,
        };
        const current = existingBySku.get(row.sku);
        if (current) {
          await catalogueRepo.updateProduct(tx, current.id, data);
          updated++;
        } else {
          let slug = slugify(`${row.brand} ${row.name}`) || slugify(row.sku);
          if (await catalogueRepo.slugTaken(tx, slug)) slug = `${slug}-${slugify(row.sku)}`;
          await catalogueRepo.insertProduct(tx, { ...data, slug, isActive: true });
          created++;
        }
      }

      await auditService.record(tx, actor, "catalogue.import", "import", null, { created, updated, categoriesCreated });
      return { created, updated, categoriesCreated };
    });
  },
};
