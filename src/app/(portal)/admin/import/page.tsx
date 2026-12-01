import type { Metadata } from "next";
import { requirePagePermission } from "@/server/auth/session";
import { Card, CardHeader, LinkButton, PageHeader } from "@/components/ui";
import { CSV_COLUMNS, REQUIRED_CSV_COLUMNS } from "@/lib/csv";
import { AVAILABILITY } from "@/domain/catalogue";
import { ImportForms } from "./import-form";

export const metadata: Metadata = { title: "CSV import" };

export default async function ImportPage() {
  await requirePagePermission("catalogue:manage");
  return (
    <>
      <PageHeader
        title="Import products from CSV"
        description="Bulk-load or update the catalogue from a Harvey Norman price list exported to CSV."
        actions={
          <LinkButton href="/product-import-template.csv" variant="outline" download>
            Download template
          </LinkButton>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <Card className="p-5">
          <ImportForms />
        </Card>
        <Card>
          <CardHeader title="File format" />
          <div className="space-y-3 p-5 text-sm">
            <p>The first row must contain column headers:</p>
            <ul className="space-y-1 font-mono text-xs">
              {CSV_COLUMNS.map((c) => (
                <li key={c}>
                  {c}
                  {(REQUIRED_CSV_COLUMNS as readonly string[]).includes(c) && <span className="text-danger"> *</span>}
                </li>
              ))}
            </ul>
            <p className="text-muted">
              <strong>price</strong> is SBD excluding GST (e.g. 12499.00). <strong>specs</strong> uses
              “Name: Value” pairs separated by semicolons. <strong>availability</strong> is one of{" "}
              {AVAILABILITY.join(", ")}. Maximum file size 1 MB.
            </p>
          </div>
        </Card>
      </div>
    </>
  );
}
