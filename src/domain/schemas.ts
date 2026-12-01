import { z } from "zod";
import { parseMoneyToCents } from "./money";
import { MAX_LINE_QUANTITY } from "./pricing";
import { ROLES } from "./roles";
import { ORDER_STATUSES } from "./order-state";
import { parseSpecs } from "./specs";
import { AVAILABILITY } from "./catalogue";

/** Optional trimmed text: empty strings become undefined. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

const requiredText = (label: string, max: number) =>
  z.string().trim().min(1, `${label} is required`).max(max, `${label} is too long`);

const uuid = z.uuid("Invalid id");

const money = z
  .string()
  .trim()
  .transform((v, ctx) => {
    const cents = parseMoneyToCents(v);
    if (cents === null) {
      ctx.addIssue({ code: "custom", message: "Enter a valid amount, e.g. 1299.00" });
      return z.NEVER;
    }
    return cents;
  });

function isHttpsUrl(v: string): boolean {
  try {
    const url = new URL(v);
    return url.protocol === "https:" && Boolean(url.hostname);
  } catch {
    return false;
  }
}

/** Site-relative path (served from /public), e.g. "/images/products/laptop.svg". */
function isLocalPath(v: string): boolean {
  return /^\/(?!\/)[A-Za-z0-9._~\-/]+$/.test(v);
}

/** Optional https:// URL (empty → undefined). Rejects javascript:, data:, http:, etc. */
const httpsUrlField = (label: string) =>
  z
    .string()
    .trim()
    .max(1000)
    .optional()
    .refine((v) => !v || isHttpsUrl(v), `${label} must be a valid https:// link`)
    .transform((v) => v || undefined);

/** Optional product image: https:// URL or a local /path. */
const imageUrlField = z
  .string()
  .trim()
  .max(1000)
  .optional()
  .refine((v) => !v || isHttpsUrl(v) || isLocalPath(v), "Image URL must be an https:// link or a /path")
  .transform((v) => v || undefined);

const checkbox = z
  .union([z.literal("on"), z.literal("true"), z.literal("false"), z.boolean()])
  .optional()
  .transform((v) => v === true || v === "on" || v === "true");

export const PASSWORD_MIN = 10;
const password = z
  .string()
  .min(PASSWORD_MIN, `Password must be at least ${PASSWORD_MIN} characters`)
  .max(128)
  .regex(/[A-Za-z]/, "Password must contain a letter")
  .regex(/\d/, "Password must contain a number");

// ---------- Auth ----------
export const loginSchema = z.object({
  email: z.email("Enter a valid email").trim().toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: password,
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

// ---------- Cart ----------
export const cartItemSchema = z.object({
  productId: uuid,
  quantity: z.coerce.number().int().min(0).max(MAX_LINE_QUANTITY),
});
export const addToCartSchema = z.object({
  productId: uuid,
  quantity: z.coerce.number().int().min(1).max(MAX_LINE_QUANTITY).default(1),
});

// ---------- Quotes ----------
export const generateQuoteSchema = z.object({
  title: requiredText("Title", 150),
  justification: optionalText(2000),
  costCentre: optionalText(60),
  /** "submit" = generate and send for approval in one step (default); "draft" = save only. */
  intent: z.enum(["submit", "draft"]).default("submit"),
});
export const quoteIdSchema = z.object({ quoteId: uuid });
export const decideQuoteSchema = z.object({
  quoteId: uuid,
  decision: z.enum(["APPROVE", "REJECT"]),
  comment: optionalText(1000),
});

// ---------- Orders ----------
export const submitOrderSchema = z.object({
  quoteId: uuid,
  deliveryLocation: requiredText("Delivery location", 200),
  notes: optionalText(1000),
});
export const advanceOrderSchema = z.object({
  orderId: uuid,
  toStatus: z.enum(ORDER_STATUSES),
  note: optionalText(1000),
  supplierRef: optionalText(100),
  trackingRef: optionalText(100),
});

// ---------- Catalogue admin ----------
export const productSchema = z.object({
  id: uuid.optional().or(z.literal("").transform(() => undefined)),
  sku: requiredText("SKU", 60).transform((v) => v.toUpperCase()),
  name: requiredText("Name", 200),
  brand: requiredText("Brand", 80),
  categoryId: uuid,
  shortDescription: optionalText(300),
  description: optionalText(5000),
  specs: z
    .string()
    .optional()
    .transform((v) => parseSpecs(v ?? "")),
  imageUrl: imageUrlField,
  supplierUrl: httpsUrlField("Supplier URL"),
  price: money,
  availability: z.enum(AVAILABILITY),
  isActive: checkbox,
});
export type ProductInput = z.output<typeof productSchema>;

export const categorySchema = z.object({
  id: uuid.optional().or(z.literal("").transform(() => undefined)),
  name: requiredText("Name", 80),
  description: optionalText(300),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
});

export const toggleSchema = z.object({ id: uuid, active: checkbox });

// ---------- Users ----------
export const createUserSchema = z.object({
  name: requiredText("Name", 120),
  email: z.email("Enter a valid email").trim().toLowerCase(),
  role: z.enum(ROLES),
  department: optionalText(120),
  position: optionalText(120),
  tempPassword: password,
});
export const updateUserSchema = z.object({
  id: uuid,
  name: requiredText("Name", 120),
  role: z.enum(ROLES),
  department: optionalText(120),
  position: optionalText(120),
  isActive: checkbox,
});
export const resetPasswordSchema = z.object({ id: uuid, tempPassword: password });

// ---------- Settings ----------
export const settingsSchema = z.object({
  gstPercent: z.coerce.number().min(0).max(100).multipleOf(0.01, "Use at most 2 decimals"),
  quoteValidityDays: z.coerce.number().int().min(1).max(365),
  allowedEmailDomains: z
    .string()
    .transform((v) =>
      v
        .split(/[\s,]+/)
        .map((d) => d.trim().toLowerCase().replace(/^@/, ""))
        .filter(Boolean),
    )
    .pipe(
      z
        .array(z.string().regex(/^[a-z0-9.-]+\.[a-z]{2,}$/, "Invalid domain"))
        .min(1, "At least one domain is required"),
    ),
});

// ---------- CSV import ----------
export const csvProductRowSchema = z.object({
  sku: requiredText("sku", 60).transform((v) => v.toUpperCase()),
  name: requiredText("name", 200),
  brand: requiredText("brand", 80),
  category: requiredText("category", 80),
  price: money,
  short_description: optionalText(300),
  description: optionalText(5000),
  specs: z
    .string()
    .optional()
    .transform((v) => parseSpecs(v ?? "")),
  image_url: imageUrlField,
  supplier_url: httpsUrlField("supplier_url"),
  availability: z
    .string()
    .optional()
    .transform((v) => (v ? v.trim().toUpperCase().replace(/\s+/g, "_") : "IN_STOCK"))
    .pipe(z.enum(AVAILABILITY)),
});
export type CsvProductRow = z.output<typeof csvProductRowSchema>;
