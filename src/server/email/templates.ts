/**
 * Notification email templates. Pure functions (no I/O) so they can be unit
 * tested; every user-supplied value is HTML-escaped.
 */
import { formatMoney } from "@/domain/money";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/domain/order-state";

export type RenderedEmail = { subject: string; html: string; text: string };

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

type Row = [label: string, value: string];

/** Shared branded layout: inline styles only (email clients ignore <style>). */
function layout(opts: {
  appUrl: string;
  heading: string;
  intro: string;
  rows: Row[];
  note?: { label: string; body: string };
  cta: { label: string; url: string };
  footer?: string;
}): { html: string; text: string } {
  const rows = opts.rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:6px 12px 6px 0;color:#5b6b80;white-space:nowrap;vertical-align:top">${escapeHtml(label)}</td>` +
        `<td style="padding:6px 0;color:#0f1c2e;font-weight:600">${escapeHtml(value)}</td></tr>`,
    )
    .join("");
  const note = opts.note
    ? `<div style="margin:16px 0 0;padding:12px 14px;background:#eef2f7;border-radius:8px">` +
      `<div style="font-size:12px;color:#5b6b80;margin-bottom:4px">${escapeHtml(opts.note.label)}</div>` +
      `<div style="white-space:pre-line;color:#0f1c2e">${escapeHtml(opts.note.body)}</div></div>`
    : "";

  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#f3f6fa;font-family:Segoe UI,Arial,sans-serif;font-size:14px;line-height:1.5">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #dde4ed;border-radius:14px;overflow:hidden">
<tr><td style="background:#ffffff;padding:20px 24px 16px">
<img src="${escapeHtml(opts.appUrl)}/brand/exceed-logo.png" width="130" height="27" alt="Exceed" style="display:block;border:0;height:27px;width:130px">
<div style="margin-top:6px;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#5b6b80">SIG ICT Procurement</div>
</td></tr>
<tr><td style="height:4px;background:linear-gradient(90deg,#1f7a4d,#e6b800)"></td></tr>
<tr><td style="padding:24px">
<h1 style="margin:0 0 8px;font-size:18px;color:#0f1c2e">${escapeHtml(opts.heading)}</h1>
<p style="margin:0 0 16px;color:#334155">${escapeHtml(opts.intro)}</p>
<table role="presentation" cellpadding="0" cellspacing="0">${rows}</table>
${note}
<p style="margin:24px 0 0"><a href="${escapeHtml(opts.cta.url)}" style="display:inline-block;background:#0b3a6b;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:600">${escapeHtml(opts.cta.label)}</a></p>
</td></tr>
<tr><td style="padding:16px 24px;border-top:1px solid #dde4ed;color:#5b6b80;font-size:12px">
${escapeHtml(opts.footer ?? "You are receiving this because of your role in the SIG ICT Procurement Portal. Do not reply to this automated message.")}
</td></tr>
</table></body></html>`;

  const text = [
    opts.heading,
    "",
    opts.intro,
    "",
    ...opts.rows.map(([l, v]) => `${l}: ${v}`),
    ...(opts.note ? ["", `${opts.note.label}:`, opts.note.body] : []),
    "",
    `${opts.cta.label}: ${opts.cta.url}`,
    "",
    "— SIG ICT Procurement Portal (Exceed Enterprise Limited)",
  ].join("\n");

  return { html, text };
}

// ---------- Quotes ----------

export function quoteSubmittedEmail(p: {
  appUrl: string;
  quoteId: string;
  reference: string;
  title: string;
  totalCents: number;
  requesterName: string;
  requesterDepartment: string | null;
  justification: string | null;
}): RenderedEmail {
  const body = layout({
    appUrl: p.appUrl,
    heading: `Quote ${p.reference} needs your approval`,
    intro: `${p.requesterName} has submitted a quotation for internal procurement approval.`,
    rows: [
      ["Quote", p.reference],
      ["Title", p.title],
      ["Requested by", p.requesterDepartment ? `${p.requesterName}, ${p.requesterDepartment}` : p.requesterName],
      ["Total (incl. GST)", formatMoney(p.totalCents)],
    ],
    note: p.justification ? { label: "Justification", body: p.justification } : undefined,
    cta: { label: "Review quote", url: `${p.appUrl}/approvals` },
  });
  return { subject: `Approval needed: ${p.reference} · ${p.title}`, ...body };
}

export function quoteDecidedEmail(p: {
  appUrl: string;
  quoteId: string;
  reference: string;
  title: string;
  totalCents: number;
  approved: boolean;
  deciderName: string;
  comment: string | null;
}): RenderedEmail {
  const body = layout({
    appUrl: p.appUrl,
    heading: p.approved ? `Quote ${p.reference} was approved` : `Quote ${p.reference} was rejected`,
    intro: p.approved
      ? `${p.deciderName} approved your quotation. You can now submit it to Exceed as a purchase order.`
      : `${p.deciderName} rejected your quotation.`,
    rows: [
      ["Quote", p.reference],
      ["Title", p.title],
      ["Total (incl. GST)", formatMoney(p.totalCents)],
    ],
    note: p.comment ? { label: p.approved ? "Approver's comment" : "Reason", body: p.comment } : undefined,
    cta: { label: p.approved ? "Submit purchase order" : "View quote", url: `${p.appUrl}/quotes/${p.quoteId}` },
  });
  return {
    subject: p.approved ? `Approved: ${p.reference} · ${p.title}` : `Rejected: ${p.reference} · ${p.title}`,
    ...body,
  };
}

// ---------- Orders ----------

export function orderSubmittedEmail(p: {
  appUrl: string;
  orderId: string;
  reference: string;
  quoteReference: string;
  title: string;
  totalCents: number;
  requesterName: string;
  requesterDepartment: string | null;
  deliveryLocation: string;
  notes: string | null;
}): RenderedEmail {
  const body = layout({
    appUrl: p.appUrl,
    heading: `New purchase order ${p.reference}`,
    intro: `${p.requesterName} has submitted an approved quotation as a purchase order. Please start processing it.`,
    rows: [
      ["Order", p.reference],
      ["Quote", p.quoteReference],
      ["Title", p.title],
      ["Requested by", p.requesterDepartment ? `${p.requesterName}, ${p.requesterDepartment}` : p.requesterName],
      ["Deliver to", p.deliveryLocation],
      ["Total (incl. GST)", formatMoney(p.totalCents)],
    ],
    note: p.notes ? { label: "Notes from the officer", body: p.notes } : undefined,
    cta: { label: "Open order", url: `${p.appUrl}/orders/${p.orderId}` },
  });
  return { subject: `New order ${p.reference} · ${p.title}`, ...body };
}

const STATUS_INTRO: Record<OrderStatus, string> = {
  SUBMITTED: "Your purchase order has been received.",
  PROCESSING: "Exceed Enterprise has started processing your order.",
  ORDERED_FROM_SUPPLIER: "Your items have been ordered from Harvey Norman.",
  SHIPPED: "Your order is on its way.",
  DELIVERED: "Your order has been delivered.",
  CANCELLED: "Your order has been cancelled.",
};

export function orderStatusEmail(p: {
  appUrl: string;
  orderId: string;
  reference: string;
  title: string;
  status: OrderStatus;
  supplierRef: string | null;
  trackingRef: string | null;
  note: string | null;
}): RenderedEmail {
  const label = ORDER_STATUS_LABEL[p.status];
  const rows: Row[] = [
    ["Order", p.reference],
    ["Title", p.title],
    ["Status", label],
  ];
  if (p.status === "ORDERED_FROM_SUPPLIER" && p.supplierRef) rows.push(["Supplier reference", p.supplierRef]);
  if (p.status === "SHIPPED" && p.trackingRef) rows.push(["Tracking", p.trackingRef]);
  const body = layout({
    appUrl: p.appUrl,
    heading: `Order ${p.reference}: ${label}`,
    intro: STATUS_INTRO[p.status],
    rows,
    note: p.note ? { label: p.status === "CANCELLED" ? "Reason" : "Note from Exceed", body: p.note } : undefined,
    cta: { label: "Track order", url: `${p.appUrl}/orders/${p.orderId}` },
  });
  return { subject: `${p.reference} ${label.toLowerCase()} · ${p.title}`, ...body };
}

// ---------- Delivery policy ----------

/** Minutes to wait before retry n (1-based), then give up. */
const RETRY_DELAYS_MIN = [1, 5, 15, 60, 360];
export const MAX_EMAIL_ATTEMPTS = RETRY_DELAYS_MIN.length + 1;

/** Next attempt time after `attempts` failed tries, or null when it's time to give up. */
export function nextRetryAt(attempts: number, now = new Date()): Date | null {
  if (attempts >= MAX_EMAIL_ATTEMPTS) return null;
  const minutes = RETRY_DELAYS_MIN[Math.max(0, attempts - 1)] ?? RETRY_DELAYS_MIN.at(-1)!;
  return new Date(now.getTime() + minutes * 60_000);
}
