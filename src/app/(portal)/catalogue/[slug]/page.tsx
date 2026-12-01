import type { Metadata } from "next";
import Link from "next/link";
import { requirePagePermission } from "@/server/auth/session";
import { catalogueService } from "@/server/services/catalogue.service";
import { orNotFound } from "@/server/page-helpers";
import { can } from "@/domain/roles";
import { formatMoney } from "@/domain/money";
import { Card, LinkButton, PageHeader } from "@/components/ui";
import { ProductImage } from "@/components/product-image";
import { AvailabilityBadge } from "@/components/status";
import { AddToCart } from "@/components/catalogue/add-to-cart";

export const metadata: Metadata = { title: "Product" };

export default async function ProductPage({ params }: PageProps<"/catalogue/[slug]">) {
  const actor = await requirePagePermission("catalogue:read");
  const { slug } = await params;
  const { product, related } = await orNotFound(catalogueService.getProductBySlug(actor, slug));
  const specs = Object.entries(product.specs ?? {});

  return (
    <>
      <PageHeader
        eyebrow={
          <nav aria-label="Breadcrumb" className="flex gap-1">
            <Link href="/catalogue" className="hover:underline">
              Catalogue
            </Link>
            <span>/</span>
            <Link href={`/catalogue?category=${product.category.slug}`} className="hover:underline">
              {product.category.name}
            </Link>
          </nav>
        }
        title={product.name}
        actions={
          can(actor.role, "catalogue:manage") ? (
            <LinkButton href={`/admin/products/${product.id}`} variant="outline">
              Edit product
            </LinkButton>
          ) : undefined
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card className="p-4">
          <ProductImage src={product.imageUrl} alt={product.name} className="h-80 rounded-xl" />
        </Card>

        <Card className="p-5">
          <p className="text-sm text-muted">
            {product.brand} · SKU <span className="font-mono">{product.sku}</span>
          </p>
          <p className="mt-3 text-3xl font-semibold tabular-nums">{formatMoney(product.unitPriceCents)}</p>
          <p className="text-xs text-muted">per unit, excluding GST</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <AvailabilityBadge availability={product.availability} />
            {!product.isActive && <span className="text-xs font-medium text-danger">Inactive</span>}
          </div>
          {product.shortDescription && <p className="mt-4 text-sm">{product.shortDescription}</p>}
          {can(actor.role, "cart:manage") && (
            <div className="mt-5 border-t border-border pt-5">
              <AddToCart productId={product.id} productName={product.name} size="lg" disabled={product.availability === "OUT_OF_STOCK"} />
            </div>
          )}
          <p className="mt-5 text-xs text-muted">
            Supplied through {product.supplier}.
            {product.supplierUrl && (
              <>
                {" "}
                <a href={product.supplierUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                  View on supplier site
                </a>
              </>
            )}
          </p>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card>
          <div className="border-b border-border px-5 py-4">
            <h2 className="text-base font-semibold">Specifications</h2>
          </div>
          {specs.length === 0 ? (
            <p className="px-5 py-4 text-sm text-muted">No specifications listed.</p>
          ) : (
            <dl className="divide-y divide-border">
              {specs.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[minmax(120px,1fr)_2fr] gap-4 px-5 py-2.5 text-sm">
                  <dt className="text-muted">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          )}
          {product.description && (
            <div className="border-t border-border px-5 py-4">
              <h3 className="mb-2 text-sm font-semibold">Description</h3>
              <p className="whitespace-pre-line text-sm text-foreground/90">{product.description}</p>
            </div>
          )}
        </Card>

        {related.length > 0 && (
          <Card>
            <div className="border-b border-border px-5 py-4">
              <h2 className="text-base font-semibold">More in {product.category.name}</h2>
            </div>
            <ul className="divide-y divide-border">
              {related.map((r) => (
                <li key={r.id}>
                  <Link href={`/catalogue/${r.slug}`} className="flex items-center gap-3 px-5 py-3 hover:bg-surface-muted">
                    <ProductImage src={r.imageUrl} alt="" className="h-12 w-12 shrink-0" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{r.name}</p>
                      <p className="text-sm text-muted tabular-nums">{formatMoney(r.unitPriceCents)}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </>
  );
}
