import type { Metadata } from "next";
import Link from "next/link";
import { requirePagePermission } from "@/server/auth/session";
import { catalogueService } from "@/server/services/catalogue.service";
import { formatMoney } from "@/domain/money";
import { Alert, Button, Card, EmptyState, Input, LinkButton, PageHeader, Pagination, Table, td, th, withParams } from "@/components/ui";
import { AutoSubmitSelect } from "@/components/auto-submit-select";
import { AvailabilityBadge } from "@/components/status";
import { ProductImage } from "@/components/product-image";
import { pageParam, param } from "@/lib/utils";
import { ToggleActiveButton } from "./toggle-active";

export const metadata: Metadata = { title: "Manage products" };

export default async function AdminProductsPage({ searchParams }: PageProps<"/admin/products">) {
  const actor = await requirePagePermission("catalogue:manage");
  const sp = await searchParams;
  const q = param(sp.q) ?? "";
  const category = param(sp.category) ?? "";
  const page = pageParam(sp.page);
  const [result, categories] = await Promise.all([
    catalogueService.listProducts(actor, { q, category, page, includeInactive: true, pageSize: 25, sort: "name" }),
    catalogueService.listCategories(actor, { withInactiveCounts: true }),
  ]);

  return (
    <>
      <PageHeader
        title="Products"
        description="Maintain the ICT catalogue: specifications, images and pricing (SBD, excluding GST)."
        actions={
          <>
            <LinkButton href="/admin/import" variant="outline">
              Import CSV
            </LinkButton>
            <LinkButton href="/admin/products/new">Add product</LinkButton>
          </>
        }
      />
      {param(sp.saved) === "1" && <Alert tone="success" className="mb-4">Product saved.</Alert>}
      <Card>
        <form className="flex flex-wrap gap-2 border-b border-border p-4" role="search">
          <Input name="q" defaultValue={q} placeholder="Search name, brand or SKU…" aria-label="Search" className="min-w-0 flex-1 basis-60" />
          <AutoSubmitSelect name="category" defaultValue={category} aria-label="Category" className="w-auto">
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name} ({c.productCount})
              </option>
            ))}
          </AutoSubmitSelect>
          <Button type="submit" variant="secondary">
            Search
          </Button>
        </form>
        {result.rows.length === 0 ? (
          <EmptyState title="No products" action={<LinkButton href="/admin/products/new">Add product</LinkButton>} />
        ) : (
          <Table>
            <thead>
              <tr>
                <th className={th}>Product</th>
                <th className={th}>Category</th>
                <th className={`${th} text-right`}>Price</th>
                <th className={th}>Availability</th>
                <th className={th}>Status</th>
                <th className={th}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {result.rows.map((p) => (
                <tr key={p.id} className={p.isActive ? undefined : "bg-surface-muted/70 text-muted"}>
                  <td className={td}>
                    <div className="flex items-center gap-3">
                      <ProductImage src={p.imageUrl} alt="" className="h-10 w-10 shrink-0" />
                      <div className="min-w-0">
                        <Link href={`/admin/products/${p.id}`} className="font-medium text-primary hover:underline">
                          {p.name}
                        </Link>
                        <p className="text-xs text-muted">
                          {p.brand} · <span className="font-mono">{p.sku}</span>
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className={td}>{p.category.name}</td>
                  <td className={`${td} text-right tabular-nums`}>{formatMoney(p.unitPriceCents)}</td>
                  <td className={td}>
                    <AvailabilityBadge availability={p.availability} />
                  </td>
                  <td className={td}>{p.isActive ? "Active" : "Inactive"}</td>
                  <td className={`${td} text-right`}>
                    <div className="flex justify-end gap-1">
                      <LinkButton href={`/admin/products/${p.id}`} variant="ghost" size="sm">
                        Edit
                      </LinkButton>
                      <ToggleActiveButton id={p.id} active={p.isActive} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <Pagination
          page={result.page}
          pageCount={result.pageCount}
          hrefFor={(n) => withParams("/admin/products", { q, category, page: n })}
        />
      </Card>
    </>
  );
}
