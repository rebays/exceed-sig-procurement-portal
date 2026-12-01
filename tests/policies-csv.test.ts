import { describe, expect, it } from "vitest";
import {
  assertCanDecideQuote,
  assertCanViewOrder,
  assertCanViewQuote,
  canDecideQuote,
  canViewQuote,
} from "@/server/authz/policies";
import { ForbiddenError, NotFoundError } from "@/domain/errors";
import { parseProductCsv } from "@/lib/csv";

const officer = { id: "u1", role: "OFFICER" as const };
const otherOfficer = { id: "u2", role: "OFFICER" as const };
const approver = { id: "u3", role: "APPROVER" as const };
const admin = { id: "u4", role: "ADMIN" as const };

describe("quote and order policies", () => {
  const quote = { createdById: "u1" };

  it("lets officers see only their own quotes", () => {
    expect(canViewQuote(officer, quote)).toBe(true);
    expect(canViewQuote(otherOfficer, quote)).toBe(false);
    expect(() => assertCanViewQuote(otherOfficer, quote)).toThrow(NotFoundError);
    expect(canViewQuote(approver, quote)).toBe(true);
    expect(canViewQuote(admin, quote)).toBe(true);
  });

  it("enforces segregation of duties for approval", () => {
    expect(canDecideQuote(approver, quote)).toBe(true);
    expect(canDecideQuote(approver, { createdById: approver.id })).toBe(false);
    expect(() => assertCanDecideQuote(approver, { createdById: approver.id })).toThrow(ForbiddenError);
    expect(() => assertCanDecideQuote(officer, quote)).toThrow(ForbiddenError);
    expect(() => assertCanDecideQuote(admin, quote)).toThrow(ForbiddenError);
  });

  it("restricts order visibility", () => {
    expect(() => assertCanViewOrder(otherOfficer, { createdById: "u1" })).toThrow(NotFoundError);
    expect(() => assertCanViewOrder(admin, { createdById: "u1" })).not.toThrow();
  });
});

describe("CSV import parsing", () => {
  const header = "sku,name,brand,category,price,specs,availability";

  it("parses valid rows", () => {
    const r = parseProductCsv(`${header}\nhn-1,Laptop,HP,Laptops,"1,299.00","RAM: 16GB; CPU: i5",low stock\n`);
    expect(r.errors).toEqual([]);
    expect(r.rows[0]).toMatchObject({ sku: "HN-1", price: 129900, availability: "LOW_STOCK", specs: { RAM: "16GB", CPU: "i5" } });
  });

  it("reports row errors with spreadsheet line numbers", () => {
    const r = parseProductCsv(`${header}\nA,Name,Brand,Cat,abc,,\n,NoSku,Brand,Cat,10,,\nB,Ok,Brand,Cat,10,,\nB,Dup,Brand,Cat,10,,`);
    expect(r.rows.map((x) => x.sku)).toEqual(["B"]);
    expect(r.errors.map((e) => e.line)).toEqual([2, 3, 5]);
  });

  it("rejects unsafe image and supplier links", () => {
    const h = "sku,name,brand,category,price,image_url,supplier_url";
    const r = parseProductCsv(
      [
        h,
        "A,N,B,C,10,javascript:alert(1),",
        "B,N,B,C,10,,\"data:text/html;base64,xx\"",
        "C,N,B,C,10,http://tracker.example/x.png,",
        "D,N,B,C,10,//evil.example/x.png,",
        "E,N,B,C,10,/images/products/laptop.svg,https://www.harveynorman.com.au/x",
      ].join("\n"),
    );
    expect(r.rows.map((x) => x.sku)).toEqual(["E"]);
    expect(r.errors.map((e) => e.sku)).toEqual(["A", "B", "C", "D"]);
  });

  it("requires mandatory columns", () => {
    const r = parseProductCsv("sku,name\nA,B");
    expect(r.rows).toHaveLength(0);
    expect(r.errors[0].messages[0]).toMatch(/Missing required column/);
  });
});
