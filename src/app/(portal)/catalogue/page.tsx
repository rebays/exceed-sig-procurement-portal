import type { Metadata } from "next";
import Link from "next/link";
import { requirePagePermission } from "@/server/auth/session";
import { catalogueService } from "@/server/services/catalogue.service";
import type { ProductSort } from "@/server/repositories/catalogue.repo";
import { can } from "@/domain/roles";
import { formatMoney } from "@/domain/money";
import { SUPPLIER_NAME } from "@/domain/catalogue";
import { Button, Card, EmptyState, Input, LinkButton, PageHeader, Pagination, withParams } from "@/components/ui";
import { AutoSubmitSelect } from "@/components/auto-submit-select";
import { ProductImage } from "@/components/product-image";
import { AvailabilityBadge } from "@/components/status";
import { AddToCartButton } from "@/components/catalogue/add-to-cart";
import { cn, pageParam, param } from "@/lib/utils";

export const metadata: Metadata = { title: "Catalogue" };

const SORT_OPTIONS: { value: ProductSort; label: string }[] = [
  { value: "name", label: "Name (A–Z)" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "newest", label: "Newest" },
];

export default async function CataloguePage({ searchParams }: PageProps<"/catalogue">) {
  const actor = await requirePagePermission("catalogue:read");
  const sp = await searchParams;
  const q = param(sp.q) ?? "";
  const category = param(sp.category) ?? "";
  const sortRaw = param(sp.sort);
  const sort = SORT_OPTIONS.some((o) => o.value === sortRaw) ? (sortRaw as ProductSort) : "name";
  const page = pageParam(sp.page);

  const [result, categories] = await Promise.all([
    catalogueService.listProducts(actor, { q, category, sort, page }),
    catalogueService.listCategories(actor),
  ]);
  const canBuy = can(actor.role, "cart:manage");
  const activeCategory = categories.find((c) => c.slug === category);
  const href = (overrides: Record<string, string | number | undefined>) =>
    withParams("/catalogue", { q, category, sort: sort === "name" ? undefined : sort, ...overrides });

  return (
    <>
      <PageHeader
        title={activeCategory ? activeCategory.name : "ICT Product Catalogue"}
        description={
          activeCategory?.description ??
          `ICT equipment and software available through ${SUPPLIER_NAME}. All prices in SBD, excluding GST.`
        }
        actions={
          can(actor.role, "catalogue:manage") ? (
            <LinkButton href="/admin/products/new" variant="outline">
              Add product
            </LinkButton>
          ) : undefined
        }
      />

      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <aside>
          <nav aria-label="Categories" className="space-y-1">
            <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wide text-muted">Categories</p>
            <Link
              href={href({ category: undefined, page: undefined })}
              className={cn(
                "flex justify-between rounded-md px-3 py-2 text-sm",
                !category ? "bg-primary-soft font-medium text-primary" : "hover:bg-surface-muted",
              )}
            >
              All products
            </Link>
            {categories.map((c) => (
              <Link
                key={c.id}
                href={href({ category: c.slug, page: undefined })}
                className={cn(
                  "flex justify-between rounded-md px-3 py-2 text-sm",
                  category === c.slug ? "bg-primary-soft font-medium text-primary" : "hover:bg-surface-muted",
                )}
              >
                <span>{c.name}</span>
                <span className="text-muted">{c.productCount}</span>
              </Link>
            ))}
          </nav>
        </aside>

        <section>
          <form className="mb-5 flex flex-wrap gap-2" role="search">
            {category && <input type="hidden" name="category" value={category} />}
            <Input
              name="q"
              defaultValue={q}
              placeholder="Search by name, brand or SKU…"
              aria-label="Search products"
              className="min-w-0 flex-1 basis-64"
            />
            <AutoSubmitSelect name="sort" defaultValue={sort} aria-label="Sort" className="w-auto">
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </AutoSubmitSelect>
            <Button type="submit" variant="secondary">
              Search
            </Button>
          </form>

          <p className="mb-3 text-sm text-muted">
            {result.total} product{result.total === 1 ? "" : "s"}
            {q && (
              <>
                {" "}
                matching “{q}” ·{" "}
                <Link href={href({ q: undefined, page: undefined })} className="text-primary hover:underline">
                  clear search
                </Link>
              </>
            )}
          </p>

          {result.rows.length === 0 ? (
            <Card>
              <EmptyState title="No products found" description="Try a different search term or category." />
            </Card>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {result.rows.map((p) => (
                <li key={p.id}>
                  <Card className="flex h-full flex-col overflow-hidden">
                    <Link href={`/catalogue/${p.slug}`} className="block">
                      <ProductImage src={p.imageUrl} alt={p.name} className="h-44 rounded-none" />
                    </Link>
                    <div className="flex flex-1 flex-col p-4">
                      <p className="text-xs font-medium uppercase tracking-wide text-muted">
                        {p.brand} · {p.category.name}
                      </p>
                      <Link href={`/catalogue/${p.slug}`} className="mt-1 font-medium leading-snug hover:text-primary">
                        {p.name}
                      </Link>
                      {p.shortDescription && <p className="mt-1 line-clamp-2 text-sm text-muted">{p.shortDescription}</p>}
                      <div className="mt-auto pt-4">
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <p className="text-lg font-semibold tabular-nums">{formatMoney(p.unitPriceCents)}</p>
                          <AvailabilityBadge availability={p.availability} />
                        </div>
                        {!p.isActive && <p className="mb-2 text-xs font-medium text-danger">Inactive (hidden from officers)</p>}
                        {canBuy && <AddToCartButton productId={p.id} disabled={p.availability === "OUT_OF_STOCK"} />}
                      </div>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          )}
          <Pagination page={result.page} pageCount={result.pageCount} hrefFor={(n) => href({ page: n })} />
        </section>
      </div>
    </>
  );
}
