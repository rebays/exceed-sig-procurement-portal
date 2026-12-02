/**
 * Idempotent seed: categories, sample products, default settings and one demo
 * user per role. Safe to re-run; existing users and their passwords are kept.
 *
 *   npm run db:seed
 */
import { config } from "dotenv";
config({ path: ".env.local" });
config();

import bcrypt from "bcryptjs";
import { sql } from "drizzle-orm";
import { getDb } from "../src/db/client";
import { categories, products, settings, users } from "../src/db/schema";
import { slugify } from "../src/domain/specs";
import { SEED_CATEGORIES, SEED_PRODUCTS, SEED_USERS } from "./seed-data";

async function main() {
  const db = getDb();
  const password = process.env.SEED_PASSWORD;

  // Categories
  const catRows = await db
    .insert(categories)
    .values(SEED_CATEGORIES.map(({ slug, name, description, sortOrder }) => ({ slug, name, description, sortOrder })))
    .onConflictDoUpdate({
      target: categories.slug,
      set: { name: sql`excluded.name`, description: sql`excluded.description`, sortOrder: sql`excluded.sort_order` },
    })
    .returning();
  const catBySlug = new Map(catRows.map((c) => [c.slug, c.id]));
  const imageBySlug = new Map(SEED_CATEGORIES.map((c) => [c.slug, c.image]));
  console.log(`✓ ${catRows.length} categories`);

  // Products (upsert by SKU)
  const productValues = SEED_PRODUCTS.map((p) => ({
    sku: p.sku,
    slug: slugify(`${p.brand} ${p.name}`),
    name: p.name,
    brand: p.brand,
    categoryId: catBySlug.get(p.category)!,
    shortDescription: p.shortDescription,
    description: `${p.shortDescription}\n\nSupplied through Harvey Norman Solomon Islands. Pricing is indicative and confirmed at the time of order.`,
    specs: p.specs,
    imageUrl: p.photo ? `/images/products/photos/${p.photo}.webp` : `/images/products/${imageBySlug.get(p.category)}.svg`,
    unitPriceCents: Math.round(p.price * 100),
    availability: p.availability ?? ("IN_STOCK" as const),
    isActive: true,
  }));
  await db
    .insert(products)
    .values(productValues)
    .onConflictDoUpdate({
      target: products.sku,
      set: {
        name: sql`excluded.name`,
        brand: sql`excluded.brand`,
        categoryId: sql`excluded.category_id`,
        shortDescription: sql`excluded.short_description`,
        specs: sql`excluded.specs`,
        imageUrl: sql`excluded.image_url`,
        unitPriceCents: sql`excluded.unit_price_cents`,
        availability: sql`excluded.availability`,
      },
    });
  console.log(`✓ ${productValues.length} products`);

  // Settings (don't overwrite values an admin has changed)
  const domains = (process.env.ALLOWED_EMAIL_DOMAINS ?? "gov.sb,exceed.com.sb")
    .split(",")
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
  await db
    .insert(settings)
    .values([
      { key: "gst_bps", value: 1000 },
      { key: "quote_validity_days", value: 30 },
      { key: "allowed_email_domains", value: domains },
    ])
    .onConflictDoNothing();
  console.log("✓ settings");

  // Demo users (created once; passwords never overwritten). Opt-in only, and
  // never in production — they would be well-known accounts with known passwords.
  if (process.env.SEED_DEMO_USERS !== "true") {
    console.log("• demo users skipped (set SEED_DEMO_USERS=true to create them)");
    return;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to create demo users with NODE_ENV=production. Use `npm run user:create` instead.");
  }
  if (!password) throw new Error("Set SEED_PASSWORD in .env.local to create demo users.");
  const passwordHash = await bcrypt.hash(password, 12);
  const created = await db
    .insert(users)
    .values(SEED_USERS.map((u) => ({ ...u, passwordHash, mustChangePassword: false })))
    .onConflictDoNothing({ target: users.email })
    .returning({ email: users.email });
  console.log(`✓ users (${created.length} new): ${SEED_USERS.map((u) => u.email).join(", ")}`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
