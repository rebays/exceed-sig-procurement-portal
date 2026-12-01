import { describe, expect, it } from "vitest";
import {
  MAX_EMAIL_ATTEMPTS,
  escapeHtml,
  nextRetryAt,
  orderStatusEmail,
  orderSubmittedEmail,
  quoteDecidedEmail,
  quoteSubmittedEmail,
} from "@/server/email/templates";

const appUrl = "https://portal.example.sb";

describe("email templates", () => {
  it("escapes user-supplied content", () => {
    expect(escapeHtml(`<script>alert("x")</script> & 'y'`)).toBe(
      "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;y&#39;",
    );
    const email = quoteSubmittedEmail({
      appUrl,
      quoteId: "q1",
      reference: "QT-2026-0001",
      title: "<img src=x onerror=alert(1)>",
      totalCents: 123456,
      requesterName: "Officer",
      requesterDepartment: null,
      justification: "Need <b>laptops</b>",
    });
    expect(email.html).not.toContain("<img src=x");
    expect(email.html).toContain("&lt;img src=x onerror=alert(1)&gt;");
    expect(email.html).not.toContain("<b>laptops</b>");
    expect(email.subject).toContain("QT-2026-0001");
    expect(email.text).toContain("SBD 1,234.56");
    expect(email.text).toContain(`${appUrl}/approvals`);
  });

  it("tells the officer whether a quote was approved or rejected", () => {
    const base = { appUrl, quoteId: "q1", reference: "QT-1", title: "Laptops", totalCents: 100, deciderName: "Approver" };
    const approved = quoteDecidedEmail({ ...base, approved: true, comment: null });
    const rejected = quoteDecidedEmail({ ...base, approved: false, comment: "Over budget" });
    expect(approved.subject).toMatch(/^Approved/);
    expect(approved.text).toContain(`${appUrl}/quotes/q1`);
    expect(rejected.subject).toMatch(/^Rejected/);
    expect(rejected.text).toContain("Reason:\nOver budget");
  });

  it("links new orders for Exceed admins", () => {
    const email = orderSubmittedEmail({
      appUrl,
      orderId: "o1",
      reference: "ORD-2026-0003",
      quoteReference: "QT-2026-0003",
      title: "Laptops",
      totalCents: 5279560,
      requesterName: "Officer",
      requesterDepartment: "ICTSD",
      deliveryLocation: "Level 2, Honiara",
      notes: null,
    });
    expect(email.subject).toBe("New order ORD-2026-0003 · Laptops");
    expect(email.text).toContain("Deliver to: Level 2, Honiara");
    expect(email.text).toContain(`${appUrl}/orders/o1`);
  });

  it("includes references relevant to the order status", () => {
    const base = { appUrl, orderId: "o1", reference: "ORD-1", title: "Laptops", supplierRef: "HN-PO-1", trackingRef: "TRK-9", note: null };
    expect(orderStatusEmail({ ...base, status: "ORDERED_FROM_SUPPLIER" }).text).toContain("Supplier reference: HN-PO-1");
    expect(orderStatusEmail({ ...base, status: "ORDERED_FROM_SUPPLIER" }).text).not.toContain("TRK-9");
    expect(orderStatusEmail({ ...base, status: "SHIPPED" }).text).toContain("Tracking: TRK-9");
    const cancelled = orderStatusEmail({ ...base, status: "CANCELLED", note: "Duplicate order" });
    expect(cancelled.subject).toBe("ORD-1 cancelled · Laptops");
    expect(cancelled.text).toContain("Reason:\nDuplicate order");
  });
});

describe("retry schedule", () => {
  const now = new Date("2026-12-01T00:00:00Z");
  const minutesAfter = (d: Date | null) => (d ? (d.getTime() - now.getTime()) / 60_000 : null);

  it("backs off 1, 5, 15, 60, 360 minutes then gives up", () => {
    expect([1, 2, 3, 4, 5].map((n) => minutesAfter(nextRetryAt(n, now)))).toEqual([1, 5, 15, 60, 360]);
    expect(nextRetryAt(MAX_EMAIL_ATTEMPTS, now)).toBeNull();
    expect(MAX_EMAIL_ATTEMPTS).toBe(6);
  });
});
