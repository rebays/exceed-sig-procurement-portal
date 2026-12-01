import type { Metadata } from "next";
import Link from "next/link";
import { PackageSearch, Plus, Search } from "lucide-react";
import { requirePagePermission } from "@/server/auth/session";
import { catalogueService } from "@/server/services/catalogue.service";
import type { ProductSort } from "@/server/repositories/catalogue.repo";
import { can } from "@/domain/roles";
import { formatMoney } from "@/domain/money";
import { SUPPLIER_NAME } from "@/domain/catalogue";
import { Card, EmptyState, LinkButton, PageHeader, Pagination, withParams } from "@/components/ui";
import { AutoSubmitSelect } from "@/components/auto-submit-select";
import { ProductImage } from "@/components/product-image";
import { AvailabilityBadge } from "@/components/status";
import { AddToCart } from "@/components/catalogue/add-to-cart";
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
  const totalProducts = categories.reduce((n, c) => n + c.productCount, 0);
  const href = (overrides: Record<string, string | number | undefined>) =>
    withParams("/catalogue", { q, category, sort: sort === "name" ? undefined : sort, ...overrides });

  const chip = (active: boolean) =>
    cn(
      "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
      active
        ? "border-primary bg-primary text-primary-foreground shadow-sm"
        : "border-border bg-surface text-muted hover:border-border-strong hover:text-foreground",
    );

  return (
    <>
      <PageHeader
        title={activeCategory ? activeCategory.name : "ICT Product Catalogue"}
        description={
          activeCategory?.description ??
          `ICT equipment and software available through ${SUPPLIER_NAME}. Prices in SBD, excluding GST.`
        }
        actions={
          can(actor.role, "catalogue:manage") ? (
            <LinkButton href="/admin/products/new" variant="outline">
              <Plus aria-hidden /> Add product
            </LinkButton>
          ) : undefined
        }
      />

      {/* Search + sort */}
      <form className="mb-4 flex flex-wrap gap-2" role="search">
        {category && <input type="hidden" name="category" value={category} />}
        <div className="relative min-w-0 flex-1 basis-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            name="q"
            defaultValue={q}
            placeholder="Search by name, brand or SKU — press Enter"
            aria-label="Search products"
            className="h-11 w-full rounded-xl border border-border bg-surface pl-9 pr-3 text-sm shadow-sm placeholder:text-muted/70 focus:border-ring focus:outline-none focus:ring-3 focus:ring-ring/20"
          />
        </div>
        <AutoSubmitSelect name="sort" defaultValue={sort} aria-label="Sort" className="h-11 w-auto rounded-xl">
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </AutoSubmitSelect>
      </form>

      {/* Category chips */}
      <nav aria-label="Categories" className="-mx-1 mb-6 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <Link href={href({ category: undefined, page: undefined })} className={chip(!category)}>
          All <span className="opacity-70">{totalProducts}</span>
        </Link>
        {categories.map((c) => (
          <Link key={c.id} href={href({ category: c.slug, page: undefined })} className={chip(category === c.slug)}>
            {c.name} <span className="opacity-70">{c.productCount}</span>
          </Link>
        ))}
      </nav>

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
          <EmptyState icon={PackageSearch} title="No products found" description="Try a different search term or category." />
        </Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {result.rows.map((p) => (
            <li key={p.id}>
              <Card className="group flex h-full flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-float">
                <Link href={`/catalogue/${p.slug}`} className="relative block" tabIndex={-1} aria-hidden>
                  <ProductImage src={p.imageUrl} alt="" className="h-44 rounded-none transition group-hover:brightness-[1.03]" />
                  <span className="absolute left-3 top-3">
                    <AvailabilityBadge availability={p.availability} />
                  </span>
                </Link>
                <div className="flex flex-1 flex-col p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted">
                    {p.brand} · {p.category.name}
                  </p>
                  <Link href={`/catalogue/${p.slug}`} className="mt-1 font-semibold leading-snug hover:text-primary">
                    {p.name}
                  </Link>
                  {p.shortDescription && <p className="mt-1 line-clamp-2 text-sm text-muted">{p.shortDescription}</p>}
                  <div className="mt-auto pt-4">
                    <p className="mb-3 text-lg font-semibold tabular-nums">
                      {formatMoney(p.unitPriceCents)}
                      <span className="ml-1 text-xs font-normal text-muted">ex GST</span>
                    </p>
                    {canBuy && (
                      <AddToCart productId={p.id} productName={p.name} disabled={p.availability === "OUT_OF_STOCK"} />
                    )}
                  </div>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <Pagination page={result.page} pageCount={result.pageCount} hrefFor={(n) => href({ page: n })} />
    </>
  );
}
