"use client";

import { ActionForm, FieldError, SubmitButton } from "@/components/forms/action-form";
import { Input } from "@/components/ui";
import { deleteCategoryAction, saveCategoryAction } from "@/server/actions/admin.actions";

type Category = { id: string; name: string; description: string | null; sortOrder: number };

export function CategoryForm({ category }: { category?: Category }) {
  return (
    <ActionForm action={saveCategoryAction} resetOnSuccess={!category} className="grid gap-2 sm:grid-cols-[1fr_2fr_90px_auto] sm:items-start">
      {category && <input type="hidden" name="id" value={category.id} />}
      <div>
        <Input name="name" defaultValue={category?.name} placeholder="Name" aria-label="Name" maxLength={80} />
        <FieldError name="name" />
      </div>
      <Input name="description" defaultValue={category?.description ?? ""} placeholder="Description (optional)" aria-label="Description" maxLength={300} />
      <Input name="sortOrder" type="number" min={0} max={999} defaultValue={category?.sortOrder ?? 0} aria-label="Sort order" title="Sort order" />
      <SubmitButton variant={category ? "outline" : "primary"} pendingText="Saving…">
        {category ? "Save" : "Add category"}
      </SubmitButton>
    </ActionForm>
  );
}

export function DeleteCategoryButton({ id, disabled }: { id: string; disabled: boolean }) {
  return (
    <ActionForm action={deleteCategoryAction}>
      <input type="hidden" name="id" value={id} />
      <SubmitButton
        variant="ghost"
        size="sm"
        className="text-danger"
        disabled={disabled}
        title={disabled ? "Move or remove this category's products first" : undefined}
        pendingText="Deleting…"
      >
        Delete
      </SubmitButton>
    </ActionForm>
  );
}
