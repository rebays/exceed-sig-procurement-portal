import { describe, expect, it } from "vitest";
import { buildNav, isActivePath } from "@/components/shell/nav-config";
import { suggestQuoteTitle } from "@/lib/quote-title";

const hrefs = (role: Parameters<typeof buildNav>[0]) =>
  buildNav(role, { cartUnits: 3, approvals: 2 }).flatMap((g) => g.items.map((i) => i.href));

describe("sidebar navigation", () => {
  it("shows officers procurement pages only", () => {
    expect(hrefs("OFFICER")).toEqual(["/", "/catalogue", "/cart", "/quotes", "/orders"]);
  });

  it("adds approvals for approving officers", () => {
    const nav = buildNav("APPROVER", { cartUnits: 0, approvals: 2 });
    const approvals = nav.flatMap((g) => g.items).find((i) => i.href === "/approvals");
    expect(approvals?.badge).toBe(2);
    expect(hrefs("APPROVER")).not.toContain("/admin/products");
  });

  it("gives admins the administration group but no cart", () => {
    const h = hrefs("ADMIN");
    expect(h).toContain("/admin/users");
    expect(h).toContain("/admin/audit");
    expect(h).not.toContain("/cart");
    expect(h).not.toContain("/approvals");
  });

  it("matches active paths", () => {
    expect(isActivePath("/", "/")).toBe(true);
    expect(isActivePath("/quotes", "/")).toBe(false);
    expect(isActivePath("/quotes/abc", "/quotes")).toBe(true);
    expect(isActivePath("/quotesx", "/quotes")).toBe(false);
  });
});

describe("suggested quote title", () => {
  const now = new Date("2026-12-01T03:00:00Z");
  it("uses the first item, a count of the rest and the month", () => {
    expect(suggestQuoteTitle([{ name: "HP ProBook" }, { name: "Mouse" }, { name: "Dock" }], now)).toBe(
      "HP ProBook + 2 more · Dec 2026",
    );
    expect(suggestQuoteTitle([{ name: "Monitor" }], now)).toBe("Monitor · Dec 2026");
    expect(suggestQuoteTitle([], now)).toBe("");
  });

  it("truncates very long names", () => {
    const title = suggestQuoteTitle([{ name: "x".repeat(80) }], now);
    expect(title.startsWith("x".repeat(57) + "…")).toBe(true);
  });
});
