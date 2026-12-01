import type { Metadata } from "next";
import Link from "next/link";
import { requirePagePermission } from "@/server/auth/session";
import { catalogueService } from "@/server/services/catalogue.service";
import { orNotFound } from "@/server/page-helpers";
import { centsToDecimalString } from "@/domain/money";
import { formatSpecs } from "@/domain/specs";
import { PageHeader } from "@/components/ui";
import { formatDateTime } from "@/lib/utils";
import { ProductForm } from "../product-form";

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProductPage({ params }: PageProps<"/admin/products/[id]">) {
  const actor = await requirePagePermission("catalogue:manage");
  const { id } = await params;
  const [product, categories] = await Promise.all([
    orNotFound(catalogueService.getProductForEdit(actor, id)),
    catalogueService.listCategories(actor),
  ]);
  return (
    <>
      <PageHeader
        eyebrow={
          <Link href="/admin/products" className="hover:underline">
            ← Products
          </Link>
        }
        title={product.name}
        description={`Last updated ${formatDateTime(product.updatedAt)}. Price changes don't affect quotes already generated.`}
      />
      <ProductForm
        categories={categories}
        initial={{
          id: product.id,
          sku: product.sku,
          name: product.name,
          brand: product.brand,
          categoryId: product.categoryId,
          shortDescription: product.shortDescription ?? "",
          description: product.description ?? "",
          specs: formatSpecs(product.specs),
          imageUrl: product.imageUrl ?? "",
          supplierUrl: product.supplierUrl ?? "",
          price: centsToDecimalString(product.unitPriceCents),
          availability: product.availability,
          isActive: product.isActive,
        }}
      />
    </>
  );
}
