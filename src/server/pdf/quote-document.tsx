import { readFileSync } from "node:fs";
import path from "node:path";
import { Document, Font, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

/**
 * Exceed logo (480×99 PNG) from /public, passed to react-pdf as raw data:
 * file paths aren't resolved reliably (e.g. Windows drive letters).
 */
let logoData: Buffer | null = null;
function logo(): { data: Buffer; format: "png" } {
  logoData ??= readFileSync(path.join(process.cwd(), "public", "brand", "exceed-logo-pdf.png"));
  return { data: logoData, format: "png" };
}

// Wrap on whole words only (react-pdf hyphenates by default, e.g. "Depart-ment").
Font.registerHyphenationCallback((word) => [word]);
import { COMPANY } from "@/config/company";
import { formatBps, formatMoney } from "@/domain/money";
import { QUOTE_STATUS_LABEL, type QuoteStatus } from "@/domain/quote-state";
import { formatDate, formatDateTime } from "@/lib/utils";

export type QuoteDocumentData = {
  reference: string;
  title: string;
  status: QuoteStatus;
  createdAt: Date;
  validUntil: Date;
  costCentre: string | null;
  justification: string | null;
  gstBps: number;
  subtotalCents: number;
  gstCents: number;
  totalCents: number;
  createdBy: { name: string; email: string; department: string | null; position: string | null };
  decidedBy: { name: string; position: string | null } | null;
  decidedAt: Date | null;
  items: {
    position: number;
    sku: string;
    name: string;
    brand: string;
    unitPriceCents: number;
    quantity: number;
    lineTotalCents: number;
  }[];
};

const NAVY = "#0b3a6b";
const MUTED = "#5b6b80";
const BORDER = "#dbe2eb";

const s = StyleSheet.create({
  page: { padding: 40, fontSize: 9, fontFamily: "Helvetica", color: "#0f1c2e" },
  header: { flexDirection: "row", justifyContent: "space-between", borderBottom: `2 solid ${NAVY}`, paddingBottom: 12 },
  company: { fontSize: 11, fontFamily: "Helvetica-Bold", color: NAVY, marginTop: 6 },
  logo: { width: 120, height: 25 },
  muted: { color: MUTED },
  docTitle: { fontSize: 18, fontFamily: "Helvetica-Bold", color: NAVY, textAlign: "right" },
  meta: { flexDirection: "row", marginTop: 16, gap: 16 },
  box: { flex: 1, border: `1 solid ${BORDER}`, borderRadius: 3, padding: 8 },
  label: { fontSize: 7, color: MUTED, textTransform: "uppercase", marginBottom: 2 },
  bold: { fontFamily: "Helvetica-Bold" },
  table: { marginTop: 16, border: `1 solid ${BORDER}` },
  th: { flexDirection: "row", backgroundColor: "#eef2f7", fontFamily: "Helvetica-Bold", fontSize: 8 },
  tr: { flexDirection: "row", borderTop: `1 solid ${BORDER}` },
  cell: { padding: 5 },
  cNo: { width: "6%" },
  cItem: { width: "46%" },
  cUnit: { width: "18%", textAlign: "right" },
  cQty: { width: "10%", textAlign: "right" },
  cTotal: { width: "20%", textAlign: "right" },
  totals: { marginTop: 10, marginLeft: "auto", width: 220 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 3 },
  grand: { borderTop: `1 solid ${NAVY}`, marginTop: 3, paddingTop: 5, fontFamily: "Helvetica-Bold", fontSize: 11 },
  section: { marginTop: 16 },
  sigRow: { flexDirection: "row", gap: 24, marginTop: 28 },
  sig: { flex: 1, borderTop: `1 solid ${MUTED}`, paddingTop: 4 },
  footer: { position: "absolute", bottom: 24, left: 40, right: 40, fontSize: 7, color: MUTED, textAlign: "center" },
  stamp: { marginTop: 6, alignSelf: "flex-end", paddingVertical: 3, paddingHorizontal: 8, borderRadius: 3, fontFamily: "Helvetica-Bold", fontSize: 9 },
});

const STAMP_COLORS: Partial<Record<QuoteStatus, string>> = {
  APPROVED: "#1f7a4d",
  CONVERTED: "#1f7a4d",
  REJECTED: "#b42318",
  PENDING_APPROVAL: "#a15c00",
};

export function QuoteDocument({ q }: { q: QuoteDocumentData }) {
  const stampColor = STAMP_COLORS[q.status] ?? MUTED;
  return (
    <Document title={`Quotation ${q.reference}`} author={COMPANY.name} subject={q.title}>
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          <View>
            {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt */}
            <Image style={s.logo} src={logo()} />
            <Text style={s.company}>{COMPANY.name}</Text>
            <Text style={s.muted}>{COMPANY.tagline}</Text>
            {COMPANY.address.map((l) => (
              <Text key={l} style={s.muted}>
                {l}
              </Text>
            ))}
            <Text style={s.muted}>{COMPANY.email}</Text>
          </View>
          <View>
            <Text style={s.docTitle}>QUOTATION</Text>
            <Text style={{ textAlign: "right", marginTop: 4, fontSize: 11 }}>{q.reference}</Text>
            <Text style={[s.stamp, { color: stampColor, border: `1 solid ${stampColor}` }]}>
              {QUOTE_STATUS_LABEL[q.status].toUpperCase()}
            </Text>
          </View>
        </View>

        <View style={s.meta}>
          <View style={s.box}>
            <Text style={s.label}>Prepared for</Text>
            <Text style={s.bold}>{COMPANY.client}</Text>
            <Text>{q.createdBy.name}</Text>
            {q.createdBy.position && <Text style={s.muted}>{q.createdBy.position}</Text>}
            {q.createdBy.department && <Text style={s.muted}>{q.createdBy.department}</Text>}
            <Text style={s.muted}>{q.createdBy.email}</Text>
          </View>
          <View style={s.box}>
            <Text style={s.label}>Quotation details</Text>
            <Text>
              <Text style={s.bold}>Title: </Text>
              {q.title}
            </Text>
            <Text>
              <Text style={s.bold}>Date: </Text>
              {formatDate(q.createdAt)}
            </Text>
            <Text>
              <Text style={s.bold}>Valid until: </Text>
              {formatDate(q.validUntil)}
            </Text>
            {q.costCentre && (
              <Text>
                <Text style={s.bold}>Cost centre: </Text>
                {q.costCentre}
              </Text>
            )}
            <Text>
              <Text style={s.bold}>Currency: </Text>Solomon Islands Dollar (SBD)
            </Text>
          </View>
        </View>

        <View style={s.table}>
          <View style={s.th} fixed>
            <Text style={[s.cell, s.cNo]}>#</Text>
            <Text style={[s.cell, s.cItem]}>Item</Text>
            <Text style={[s.cell, s.cUnit]}>Unit price</Text>
            <Text style={[s.cell, s.cQty]}>Qty</Text>
            <Text style={[s.cell, s.cTotal]}>Line total</Text>
          </View>
          {q.items.map((i) => (
            <View key={i.position} style={s.tr} wrap={false}>
              <Text style={[s.cell, s.cNo]}>{i.position}</Text>
              <View style={[s.cell, s.cItem]}>
                <Text style={s.bold}>{i.name}</Text>
                <Text style={s.muted}>
                  {i.brand} · SKU {i.sku}
                </Text>
              </View>
              <Text style={[s.cell, s.cUnit]}>{formatMoney(i.unitPriceCents)}</Text>
              <Text style={[s.cell, s.cQty]}>{i.quantity}</Text>
              <Text style={[s.cell, s.cTotal]}>{formatMoney(i.lineTotalCents)}</Text>
            </View>
          ))}
        </View>

        <View style={s.totals} wrap={false}>
          <View style={s.totalRow}>
            <Text style={s.muted}>Subtotal</Text>
            <Text>{formatMoney(q.subtotalCents)}</Text>
          </View>
          <View style={s.totalRow}>
            <Text style={s.muted}>GST ({formatBps(q.gstBps)})</Text>
            <Text>{formatMoney(q.gstCents)}</Text>
          </View>
          <View style={[s.totalRow, s.grand]}>
            <Text>Total (SBD)</Text>
            <Text>{formatMoney(q.totalCents)}</Text>
          </View>
        </View>

        {q.justification && (
          <View style={s.section} wrap={false}>
            <Text style={s.label}>Justification</Text>
            <Text>{q.justification}</Text>
          </View>
        )}

        <View style={s.section} wrap={false}>
          <Text style={s.label}>Terms</Text>
          <Text style={s.muted}>
            Prices are quoted in SBD and are valid until {formatDate(q.validUntil)}. {COMPANY.supplierNote} Stock
            availability is confirmed at the time the purchase order is placed. This quotation is issued for internal
            procurement approval by the Solomon Islands Government.
          </Text>
        </View>

        <View style={s.sigRow} wrap={false}>
          <View style={s.sig}>
            <Text style={s.label}>Requested by</Text>
            <Text>{q.createdBy.name}</Text>
            <Text style={s.muted}>{formatDate(q.createdAt)}</Text>
          </View>
          <View style={s.sig}>
            <Text style={s.label}>{q.status === "REJECTED" ? "Rejected by" : "Approved by"}</Text>
            <Text>{q.decidedBy ? q.decidedBy.name : " "}</Text>
            <Text style={s.muted}>{q.decidedAt ? formatDateTime(q.decidedAt) : "Signature / date"}</Text>
          </View>
        </View>

        <Text
          style={s.footer}
          fixed
          render={({ pageNumber, totalPages }) =>
            `${COMPANY.name} · Quotation ${q.reference} · Generated by the SIG ICT Procurement Portal · Page ${pageNumber} of ${totalPages}`
          }
        />
      </Page>
    </Document>
  );
}
