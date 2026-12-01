import { relations, sql } from "drizzle-orm";
import {
  bigserial,
  boolean,
  check,
  date,
  index,
  integer,
  json,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { ROLES } from "../domain/roles";
import { QUOTE_STATUSES } from "../domain/quote-state";
import { ORDER_STATUSES } from "../domain/order-state";
import { AVAILABILITY } from "../domain/catalogue";

// ---------- Enums ----------
export const roleEnum = pgEnum("role", ROLES);
export const quoteStatusEnum = pgEnum("quote_status", QUOTE_STATUSES);
export const orderStatusEnum = pgEnum("order_status", ORDER_STATUSES);
export const availabilityEnum = pgEnum("availability", AVAILABILITY);
export const emailStatusEnum = pgEnum("email_status", ["PENDING", "SENDING", "SENT", "FAILED"]);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

// ---------- Users ----------
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  department: text("department"),
  position: text("position"),
  passwordHash: text("password_hash").notNull(),
  role: roleEnum("role").notNull().default("OFFICER"),
  isActive: boolean("is_active").notNull().default(true),
  mustChangePassword: boolean("must_change_password").notNull().default(true),
  failedAttempts: integer("failed_attempts").notNull().default(0),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  ...timestamps,
});

// ---------- Catalogue ----------
export const categories = pgTable("categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
});

export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    sku: text("sku").notNull().unique(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    brand: text("brand").notNull(),
    shortDescription: text("short_description"),
    description: text("description"),
    specs: json("specs").$type<Record<string, string>>().notNull().default({}),
    imageUrl: text("image_url"),
    unitPriceCents: integer("unit_price_cents").notNull(),
    availability: availabilityEnum("availability").notNull().default("IN_STOCK"),
    supplier: text("supplier").notNull().default("Harvey Norman"),
    supplierUrl: text("supplier_url"),
    isActive: boolean("is_active").notNull().default(true),
    ...timestamps,
  },
  (t) => [
    index("products_category_idx").on(t.categoryId),
    index("products_active_idx").on(t.isActive),
    check("products_price_nonneg", sql`${t.unitPriceCents} >= 0`),
  ],
);

// ---------- Cart (one live cart per user) ----------
export const cartItems = pgTable(
  "cart_items",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    quantity: integer("quantity").notNull(),
    addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.productId] }),
    check("cart_qty_range", sql`${t.quantity} between 1 and 999`),
  ],
);

// ---------- Settings & sequences ----------
export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  updatedById: uuid("updated_by_id").references(() => users.id, { onDelete: "set null" }),
});

/** Per-prefix, per-year counters for gapless reference numbers (e.g. key "QT-2026"). */
export const sequences = pgTable("sequences", {
  key: text("key").primaryKey(),
  value: integer("value").notNull().default(0),
});

// ---------- Quotes ----------
export const quotes = pgTable(
  "quotes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reference: text("reference").notNull().unique(),
    createdById: uuid("created_by_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    status: quoteStatusEnum("status").notNull().default("DRAFT"),
    title: text("title").notNull(),
    justification: text("justification"),
    costCentre: text("cost_centre"),
    currency: text("currency").notNull().default("SBD"),
    gstBps: integer("gst_bps").notNull(),
    subtotalCents: integer("subtotal_cents").notNull(),
    gstCents: integer("gst_cents").notNull(),
    totalCents: integer("total_cents").notNull(),
    validUntil: timestamp("valid_until", { withTimezone: true }).notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    decidedById: uuid("decided_by_id").references(() => users.id, { onDelete: "set null" }),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    decisionComment: text("decision_comment"),
    ...timestamps,
  },
  (t) => [index("quotes_created_by_idx").on(t.createdById), index("quotes_status_idx").on(t.status)],
);

/** Immutable snapshot of what was quoted (price/specs frozen at quote time). */
export const quoteItems = pgTable(
  "quote_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    quoteId: uuid("quote_id")
      .notNull()
      .references(() => quotes.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
    position: integer("position").notNull(),
    sku: text("sku").notNull(),
    name: text("name").notNull(),
    brand: text("brand").notNull(),
    specsSnapshot: json("specs_snapshot").$type<Record<string, string>>().notNull().default({}),
    unitPriceCents: integer("unit_price_cents").notNull(),
    quantity: integer("quantity").notNull(),
    lineTotalCents: integer("line_total_cents").notNull(),
  },
  (t) => [index("quote_items_quote_idx").on(t.quoteId)],
);

export const quoteEvents = pgTable(
  "quote_events",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    quoteId: uuid("quote_id")
      .notNull()
      .references(() => quotes.id, { onDelete: "cascade" }),
    fromStatus: quoteStatusEnum("from_status"),
    toStatus: quoteStatusEnum("to_status").notNull(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    comment: text("comment"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("quote_events_quote_idx").on(t.quoteId)],
);

// ---------- Orders ----------
export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reference: text("reference").notNull().unique(),
    quoteId: uuid("quote_id")
      .notNull()
      .unique()
      .references(() => quotes.id, { onDelete: "restrict" }),
    createdById: uuid("created_by_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    status: orderStatusEnum("status").notNull().default("SUBMITTED"),
    totalCents: integer("total_cents").notNull(),
    deliveryLocation: text("delivery_location").notNull(),
    notes: text("notes"),
    supplierRef: text("supplier_ref"),
    trackingRef: text("tracking_ref"),
    expectedDelivery: date("expected_delivery"),
    ...timestamps,
  },
  (t) => [index("orders_created_by_idx").on(t.createdById), index("orders_status_idx").on(t.status)],
);

export const orderEvents = pgTable(
  "order_events",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    fromStatus: orderStatusEnum("from_status"),
    toStatus: orderStatusEnum("to_status").notNull(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("order_events_order_idx").on(t.orderId)],
);

// ---------- Audit (append-only) ----------
export const auditLog = pgTable(
  "audit_log",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    actorEmail: text("actor_email"),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
  },
  (t) => [index("audit_at_idx").on(t.at), index("audit_entity_idx").on(t.entityType, t.entityId)],
);

// ---------- Email outbox ----------
/**
 * Transactional outbox: notification emails are inserted in the same database
 * transaction as the change they describe, then delivered (and retried) by
 * the email worker. An email is never lost because the mail server was down.
 */
export const emailOutbox = pgTable(
  "email_outbox",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    toEmail: text("to_email").notNull(),
    toName: text("to_name"),
    subject: text("subject").notNull(),
    html: text("html").notNull(),
    text: text("text").notNull(),
    event: text("event").notNull(),
    entityType: text("entity_type"),
    entityId: text("entity_id"),
    status: emailStatusEnum("status").notNull().default("PENDING"),
    attempts: integer("attempts").notNull().default(0),
    lastError: text("last_error"),
    nextAttemptAt: timestamp("next_attempt_at", { withTimezone: true }).notNull().defaultNow(),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [index("email_outbox_due_idx").on(t.status, t.nextAttemptAt), index("email_outbox_created_idx").on(t.createdAt)],
);

// ---------- Relations ----------
export const usersRelations = relations(users, ({ many }) => ({
  quotes: many(quotes, { relationName: "quoteCreator" }),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one }) => ({
  category: one(categories, { fields: [products.categoryId], references: [categories.id] }),
}));

export const cartItemsRelations = relations(cartItems, ({ one }) => ({
  product: one(products, { fields: [cartItems.productId], references: [products.id] }),
  user: one(users, { fields: [cartItems.userId], references: [users.id] }),
}));

export const quotesRelations = relations(quotes, ({ one, many }) => ({
  createdBy: one(users, { fields: [quotes.createdById], references: [users.id], relationName: "quoteCreator" }),
  decidedBy: one(users, { fields: [quotes.decidedById], references: [users.id], relationName: "quoteDecider" }),
  items: many(quoteItems),
  events: many(quoteEvents),
  order: one(orders, { fields: [quotes.id], references: [orders.quoteId] }),
}));

export const quoteItemsRelations = relations(quoteItems, ({ one }) => ({
  quote: one(quotes, { fields: [quoteItems.quoteId], references: [quotes.id] }),
}));

export const quoteEventsRelations = relations(quoteEvents, ({ one }) => ({
  quote: one(quotes, { fields: [quoteEvents.quoteId], references: [quotes.id] }),
  actor: one(users, { fields: [quoteEvents.actorId], references: [users.id] }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  quote: one(quotes, { fields: [orders.quoteId], references: [quotes.id] }),
  createdBy: one(users, { fields: [orders.createdById], references: [users.id] }),
  events: many(orderEvents),
}));

export const orderEventsRelations = relations(orderEvents, ({ one }) => ({
  order: one(orders, { fields: [orderEvents.orderId], references: [orders.id] }),
  actor: one(users, { fields: [orderEvents.actorId], references: [users.id] }),
}));

export const auditLogRelations = relations(auditLog, ({ one }) => ({
  actor: one(users, { fields: [auditLog.actorId], references: [users.id] }),
}));

export type UserRow = typeof users.$inferSelect;
export type ProductRow = typeof products.$inferSelect;
export type CategoryRow = typeof categories.$inferSelect;
export type QuoteRow = typeof quotes.$inferSelect;
export type QuoteItemRow = typeof quoteItems.$inferSelect;
export type OrderRow = typeof orders.$inferSelect;
export type EmailOutboxRow = typeof emailOutbox.$inferSelect;
