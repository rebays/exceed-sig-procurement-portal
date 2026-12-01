import type { Metadata } from "next";
import { requirePagePermission } from "@/server/auth/session";
import { catalogueService } from "@/server/services/catalogue.service";
import { Card, CardHeader, PageHeader } from "@/components/ui";
import { CategoryForm, DeleteCategoryButton } from "./category-forms";

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const actor = await requirePagePermission("catalogue:manage");
  const categories = await catalogueService.listCategories(actor, { withInactiveCounts: true });
  return (
    <>
      <PageHeader title="Categories" description="Group products in the catalogue. Lower sort order appears first." />
      <Card className="mb-6">
        <CardHeader title="New category" />
        <div className="p-5">
          <CategoryForm />
        </div>
      </Card>
      <Card>
        <CardHeader title={`${categories.length} categories`} />
        <ul className="divide-y divide-border">
          {categories.map((c) => (
            <li key={c.id} className="space-y-2 px-5 py-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">
                  {c.productCount} product{c.productCount === 1 ? "" : "s"} · /{c.slug}
                </span>
                <DeleteCategoryButton id={c.id} disabled={c.productCount > 0} />
              </div>
              <CategoryForm category={c} />
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
