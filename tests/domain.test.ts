import { describe, expect, it } from "vitest";
import { computeTotals, lineTotal } from "@/domain/pricing";
import { formatMoney, parseMoneyToCents, formatBps, centsToDecimalString } from "@/domain/money";
import { quoteMachine, isQuoteExpired, QUOTE_STATUSES } from "@/domain/quote-state";
import { orderMachine, ORDER_STATUSES } from "@/domain/order-state";
import { formatReference, validUntilFrom } from "@/domain/reference";
import { can, isEmailDomainAllowed, ROLES } from "@/domain/roles";
import { parseSpecs, formatSpecs, slugify } from "@/domain/specs";
import { InvalidTransitionError, ValidationError } from "@/domain/errors";
import { productSchema, settingsSchema } from "@/domain/schemas";

describe("pricing", () => {
  it("computes subtotal, GST and total in cents", () => {
    const t = computeTotals(
      [
        { unitPriceCents: 1199900, quantity: 2 },
        { unitPriceCents: 49900, quantity: 3 },
      ],
      1000,
    );
    expect(t.subtotalCents).toBe(2399800 + 149700);
    expect(t.gstCents).toBe(254950);
    expect(t.totalCents).toBe(2549500 + 254950);
    expect(t.itemCount).toBe(5);
  });

  it("rounds GST half-up to the nearest cent", () => {
    // 1005 * 10% = 100.5 -> 101
    expect(computeTotals([{ unitPriceCents: 1005, quantity: 1 }], 1000).gstCents).toBe(101);
    // 12.5% of 333 = 41.625 -> 42
    expect(computeTotals([{ unitPriceCents: 333, quantity: 1 }], 1250).gstCents).toBe(42);
  });

  it("handles an empty cart and 0% GST", () => {
    expect(computeTotals([], 1000)).toEqual({ subtotalCents: 0, gstCents: 0, totalCents: 0, itemCount: 0 });
    expect(computeTotals([{ unitPriceCents: 999, quantity: 1 }], 0).totalCents).toBe(999);
  });

  it("rejects invalid lines and rates", () => {
    expect(() => lineTotal({ unitPriceCents: 10.5, quantity: 1 })).toThrow(ValidationError);
    expect(() => lineTotal({ unitPriceCents: 100, quantity: 0 })).toThrow(ValidationError);
    expect(() => lineTotal({ unitPriceCents: 100, quantity: 1000 })).toThrow(ValidationError);
    expect(() => lineTotal({ unitPriceCents: -1, quantity: 1 })).toThrow(ValidationError);
    expect(() => computeTotals([], -1)).toThrow(ValidationError);
    expect(() => computeTotals([], 10_001)).toThrow(ValidationError);
  });
});

describe("money", () => {
  it("parses user input to cents", () => {
    expect(parseMoneyToCents("1,234.5")).toBe(123450);
    expect(parseMoneyToCents("SBD 99")).toBe(9900);
    expect(parseMoneyToCents("0.07")).toBe(7);
    expect(parseMoneyToCents("12.345")).toBeNull();
    expect(parseMoneyToCents("-5")).toBeNull();
    expect(parseMoneyToCents("abc")).toBeNull();
    expect(parseMoneyToCents("")).toBeNull();
  });

  it("formats cents", () => {
    expect(formatMoney(123456)).toBe("SBD 1,234.56");
    expect(formatMoney(5, { symbol: false })).toBe("0.05");
    expect(centsToDecimalString(1234500)).toBe("12345.00");
    expect(formatBps(1000)).toBe("10%");
    expect(formatBps(1250)).toBe("12.5%");
  });
});

describe("quote state machine", () => {
  it("follows the approval workflow", () => {
    expect(quoteMachine.next("DRAFT", "SUBMIT")).toBe("PENDING_APPROVAL");
    expect(quoteMachine.next("PENDING_APPROVAL", "APPROVE")).toBe("APPROVED");
    expect(quoteMachine.next("PENDING_APPROVAL", "REJECT")).toBe("REJECTED");
    expect(quoteMachine.next("APPROVED", "CONVERT")).toBe("CONVERTED");
  });

  it("blocks invalid transitions", () => {
    expect(() => quoteMachine.next("DRAFT", "APPROVE")).toThrow(InvalidTransitionError);
    expect(() => quoteMachine.next("APPROVED", "SUBMIT")).toThrow(InvalidTransitionError);
    expect(() => quoteMachine.next("CONVERTED", "CANCEL")).toThrow(InvalidTransitionError);
    expect(quoteMachine.can("APPROVED", "CANCEL")).toBe(false);
  });

  it("has terminal states with no outgoing transitions", () => {
    for (const s of ["REJECTED", "EXPIRED", "CANCELLED", "CONVERTED"] as const) {
      expect(quoteMachine.isTerminal(s)).toBe(true);
    }
    for (const s of QUOTE_STATUSES) expect(Array.isArray(quoteMachine.allowed(s))).toBe(true);
  });

  it("expires live quotes past their validity date only", () => {
    const past = new Date(Date.now() - 1000);
    const future = new Date(Date.now() + 86_400_000);
    expect(isQuoteExpired({ status: "PENDING_APPROVAL", validUntil: past })).toBe(true);
    expect(isQuoteExpired({ status: "APPROVED", validUntil: past })).toBe(true);
    expect(isQuoteExpired({ status: "CONVERTED", validUntil: past })).toBe(false);
    expect(isQuoteExpired({ status: "DRAFT", validUntil: future })).toBe(false);
  });
});

describe("order state machine", () => {
  it("advances through fulfilment", () => {
    let s = orderMachine.next("SUBMITTED", "START_PROCESSING");
    s = orderMachine.next(s, "PLACE_WITH_SUPPLIER");
    s = orderMachine.next(s, "SHIP");
    s = orderMachine.next(s, "DELIVER");
    expect(s).toBe("DELIVERED");
  });

  it("allows cancellation only before shipping", () => {
    expect(orderMachine.can("SUBMITTED", "CANCEL")).toBe(true);
    expect(orderMachine.can("ORDERED_FROM_SUPPLIER", "CANCEL")).toBe(true);
    expect(orderMachine.can("SHIPPED", "CANCEL")).toBe(false);
    expect(orderMachine.isTerminal("DELIVERED")).toBe(true);
    expect(orderMachine.isTerminal("CANCELLED")).toBe(true);
    expect(ORDER_STATUSES).toHaveLength(6);
  });
});

describe("references", () => {
  it("formats zero-padded references", () => {
    expect(formatReference("QT", 2026, 7)).toBe("QT-2026-0007");
    expect(formatReference("ORD", 2027, 12345)).toBe("ORD-2027-12345");
    expect(() => formatReference("QT", 2026, 0)).toThrow();
  });

  it("sets validity to end of day (Honiara, UTC+11) N days later", () => {
    // 01 Dec 2026 14:00 Honiara → valid until 31 Dec 2026 23:59:59.999 Honiara
    const d = validUntilFrom(new Date("2026-12-01T03:00:00Z"), 30);
    expect(d.toISOString()).toBe("2026-12-31T12:59:59.999Z");
    // 01 Dec 2026 22:00 Honiara (still 1 Dec) → same validity date
    expect(validUntilFrom(new Date("2026-12-01T11:00:00Z"), 30).toISOString()).toBe("2026-12-31T12:59:59.999Z");
    // 02 Dec 2026 00:30 Honiara (UTC is still 1 Dec) → one day later
    expect(validUntilFrom(new Date("2026-12-01T13:30:00Z"), 30).toISOString()).toBe("2027-01-01T12:59:59.999Z");
  });
});

describe("roles and permissions", () => {
  it("separates procurement, approval and administration duties", () => {
    expect(can("OFFICER", "quote:create")).toBe(true);
    expect(can("OFFICER", "quote:decide")).toBe(false);
    expect(can("OFFICER", "quote:read:all")).toBe(false);
    expect(can("APPROVER", "quote:decide")).toBe(true);
    expect(can("APPROVER", "order:fulfil")).toBe(false);
    expect(can("ADMIN", "order:fulfil")).toBe(true);
    expect(can("ADMIN", "quote:decide")).toBe(false);
    expect(can("ADMIN", "cart:manage")).toBe(false);
    for (const r of ROLES) expect(can(r, "catalogue:read")).toBe(true);
  });

  it("checks email domain allowlist including subdomains", () => {
    const allowed = ["gov.sb", "exceed.com.sb"];
    expect(isEmailDomainAllowed("a@ict.gov.sb", allowed)).toBe(true);
    expect(isEmailDomainAllowed("a@gov.sb", allowed)).toBe(true);
    expect(isEmailDomainAllowed("a@EXCEED.com.sb", allowed)).toBe(true);
    expect(isEmailDomainAllowed("a@notgov.sb", allowed)).toBe(false);
    expect(isEmailDomainAllowed("a@gmail.com", allowed)).toBe(false);
    expect(isEmailDomainAllowed("nodomain", allowed)).toBe(false);
  });
});

describe("specs and slugs", () => {
  it("parses newline and semicolon separated specs", () => {
    expect(parseSpecs("Processor: Intel i5\nMemory: 16GB; Ports: USB-C: 2\n\nbad line")).toEqual({
      Processor: "Intel i5",
      Memory: "16GB",
      Ports: "USB-C: 2",
    });
    expect(formatSpecs({ A: "1", B: "2" }, "; ")).toBe("A: 1; B: 2");
  });

  it("slugifies names", () => {
    expect(slugify('HP ProBook 440 G10 14" Laptop')).toBe("hp-probook-440-g10-14-laptop");
  });
});

describe("input schemas", () => {
  it("parses a product form", () => {
    const r = productSchema.safeParse({
      sku: "hn-1",
      name: "Laptop",
      brand: "HP",
      categoryId: "8b0f8d3e-4a8e-4f0e-9d2b-1f2a3b4c5d6e",
      price: "1,299.90",
      availability: "IN_STOCK",
      specs: "RAM: 16GB",
      imageUrl: "",
      isActive: "on",
    });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.sku).toBe("HN-1");
      expect(r.data.price).toBe(129990);
      expect(r.data.isActive).toBe(true);
      expect(r.data.imageUrl).toBeUndefined();
      expect(r.data.specs).toEqual({ RAM: "16GB" });
    }
  });

  it("rejects insecure image URLs and bad prices", () => {
    const r = productSchema.safeParse({
      sku: "X",
      name: "X",
      brand: "X",
      categoryId: "8b0f8d3e-4a8e-4f0e-9d2b-1f2a3b4c5d6e",
      price: "12.999",
      availability: "IN_STOCK",
      imageUrl: "javascript:alert(1)",
    });
    expect(r.success).toBe(false);
  });

  it("parses settings", () => {
    const r = settingsSchema.parse({ gstPercent: "12.5", quoteValidityDays: "45", allowedEmailDomains: "gov.sb, @exceed.com.sb" });
    expect(r).toEqual({ gstPercent: 12.5, quoteValidityDays: 45, allowedEmailDomains: ["gov.sb", "exceed.com.sb"] });
  });
});
