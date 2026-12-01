import type { Metadata } from "next";
import { requirePagePermission } from "@/server/auth/session";
import { catalogueService } from "@/server/services/catalogue.service";
import { PageHeader } from "@/components/ui";
import { ProductForm } from "../product-form";

export const metadata: Metadata = { title: "New product" };

export default async function NewProductPage() {
  const actor = await requirePagePermission("catalogue:manage");
  const categories = await catalogueService.listCategories(actor);
  return (
    <>
      <PageHeader title="Add product" />
      <ProductForm
        categories={categories}
        initial={{
          sku: "",
          name: "",
          brand: "",
          categoryId: "",
          shortDescription: "",
          description: "",
          specs: "",
          imageUrl: "",
          supplierUrl: "",
          price: "",
          availability: "IN_STOCK",
          isActive: true,
        }}
      />
    </>
  );
}
