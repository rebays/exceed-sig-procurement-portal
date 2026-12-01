"use client";

import { ActionForm, Field, SubmitButton } from "@/components/forms/action-form";
import { Card, Input, LinkButton, Select, Textarea } from "@/components/ui";
import { saveProductAction } from "@/server/actions/admin.actions";
import { AVAILABILITY, AVAILABILITY_LABEL, type Availability } from "@/domain/catalogue";

export type ProductFormValues = {
  id?: string;
  sku: string;
  name: string;
  brand: string;
  categoryId: string;
  shortDescription: string;
  description: string;
  specs: string;
  imageUrl: string;
  supplierUrl: string;
  price: string;
  availability: Availability;
  isActive: boolean;
};

export function ProductForm({
  initial,
  categories,
}: {
  initial: ProductFormValues;
  categories: { id: string; name: string }[];
}) {
  return (
    <ActionForm action={saveProductAction} className="space-y-6">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <Card className="grid gap-4 p-5 sm:grid-cols-2">
        <Field label="Product name" name="name" className="sm:col-span-2">
          <Input id="name" name="name" defaultValue={initial.name} maxLength={200} />
        </Field>
        <Field label="Brand" name="brand">
          <Input id="brand" name="brand" defaultValue={initial.brand} maxLength={80} />
        </Field>
        <Field label="SKU" name="sku" hint="Harvey Norman item code or internal code. Must be unique.">
          <Input id="sku" name="sku" defaultValue={initial.sku} maxLength={60} className="font-mono uppercase" />
        </Field>
        <Field label="Category" name="categoryId">
          <Select id="categoryId" name="categoryId" defaultValue={initial.categoryId}>
            <option value="">Select a category…</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Unit price (SBD, excl. GST)" name="price">
          <Input id="price" name="price" defaultValue={initial.price} inputMode="decimal" placeholder="0.00" />
        </Field>
        <Field label="Availability" name="availability">
          <Select id="availability" name="availability" defaultValue={initial.availability}>
            {AVAILABILITY.map((a) => (
              <option key={a} value={a}>
                {AVAILABILITY_LABEL[a]}
              </option>
            ))}
          </Select>
        </Field>
        <div className="flex items-end pb-2">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="isActive" defaultChecked={initial.isActive} className="h-4 w-4" />
            Visible in catalogue
          </label>
        </div>
      </Card>

      <Card className="grid gap-4 p-5">
        <Field label="Short description" name="shortDescription" hint="One or two sentences shown on product cards.">
          <Input id="shortDescription" name="shortDescription" defaultValue={initial.shortDescription} maxLength={300} />
        </Field>
        <Field label="Full description" name="description">
          <Textarea id="description" name="description" defaultValue={initial.description} rows={5} maxLength={5000} />
        </Field>
        <Field label="Specifications" name="specs" hint="One per line, as “Name: Value” — e.g. “Processor: Intel Core i5-1335U”.">
          <Textarea id="specs" name="specs" defaultValue={initial.specs} rows={8} className="font-mono text-xs" />
        </Field>
      </Card>

      <Card className="grid gap-4 p-5 sm:grid-cols-2">
        <Field label="Image URL" name="imageUrl" hint="https:// link, or a path under /images/…">
          <Input id="imageUrl" name="imageUrl" defaultValue={initial.imageUrl} maxLength={1000} />
        </Field>
        <Field label="Supplier product page" name="supplierUrl" hint="Optional link to the Harvey Norman listing.">
          <Input id="supplierUrl" name="supplierUrl" defaultValue={initial.supplierUrl} maxLength={1000} />
        </Field>
      </Card>

      <div className="flex justify-end gap-2">
        <LinkButton href="/admin/products" variant="outline">
          Cancel
        </LinkButton>
        <SubmitButton pendingText="Saving…">{initial.id ? "Save changes" : "Create product"}</SubmitButton>
      </div>
    </ActionForm>
  );
}
