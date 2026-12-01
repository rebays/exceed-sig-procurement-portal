"use server";

import { z } from "zod";
import {
  categorySchema,
  createUserSchema,
  productSchema,
  resetPasswordSchema,
  settingsSchema,
  toggleSchema,
  updateUserSchema,
} from "@/domain/schemas";
import { catalogueService } from "@/server/services/catalogue.service";
import { importService, MAX_IMPORT_BYTES } from "@/server/services/import.service";
import { userService } from "@/server/services/user.service";
import { settingsService } from "@/server/services/settings.service";
import { emailService } from "@/server/services/email.service";
import { createFormAction } from "./kit";

// ---------- Catalogue ----------
export const saveProductAction = createFormAction(
  productSchema,
  (actor, input) => catalogueService.saveProduct(actor, input),
  { permission: "catalogue:manage", redirectTo: () => "/admin/products?saved=1" },
);

export const toggleProductAction = createFormAction(
  toggleSchema,
  (actor, input) => catalogueService.setProductActive(actor, input.id, input.active),
  { permission: "catalogue:manage", success: (p) => `${p.name} ${p.isActive ? "activated" : "deactivated"}.` },
);

export const saveCategoryAction = createFormAction(
  categorySchema,
  (actor, input) => catalogueService.saveCategory(actor, input),
  { permission: "catalogue:manage", success: (c) => `Category “${c.name}” saved.` },
);

export const deleteCategoryAction = createFormAction(
  z.object({ id: z.uuid() }),
  async (actor, input) => {
    await catalogueService.deleteCategory(actor, input.id);
    return null;
  },
  { permission: "catalogue:manage", success: "Category deleted." },
);

// ---------- CSV import ----------
const csvFile = z.object({
  file: z
    .instanceof(File, { message: "Choose a CSV file" })
    .refine((f) => f.size > 0, "The file is empty")
    .refine((f) => f.size <= MAX_IMPORT_BYTES, "File must be 1 MB or smaller"),
});

export const previewImportAction = createFormAction(
  csvFile,
  async (actor, input) => {
    const text = await input.file.text();
    const result = importService.preview(actor, text);
    return { ...result, fileName: input.file.name, total: result.rows.length + result.errors.length };
  },
  { permission: "catalogue:manage" },
);

export const commitImportAction = createFormAction(
  csvFile,
  async (actor, input) => importService.commit(actor, await input.file.text()),
  {
    permission: "catalogue:manage",
    success: (r) => `Import complete: ${r.created} created, ${r.updated} updated.`,
  },
);

// ---------- Users ----------
export const createUserAction = createFormAction(
  createUserSchema,
  (actor, input) => userService.create(actor, input),
  { permission: "user:manage", redirectTo: () => "/admin/users?created=1" },
);

export const updateUserAction = createFormAction(
  updateUserSchema,
  (actor, input) => userService.update(actor, input),
  { permission: "user:manage", success: (u) => `${u.name} updated.` },
);

export const resetPasswordAction = createFormAction(
  resetPasswordSchema,
  async (actor, input) => {
    await userService.resetPassword(actor, input);
    return null;
  },
  { permission: "user:manage", success: "Temporary password set. The user must change it at next sign-in." },
);

// ---------- Email notifications ----------
export const retryEmailAction = createFormAction(
  z.object({ id: z.uuid() }),
  (actor, input) => emailService.retry(actor, input.id),
  { permission: "settings:manage", success: (e) => `Email to ${e.toEmail} queued for another attempt.` },
);

// ---------- Settings ----------
export const updateSettingsAction = createFormAction(
  settingsSchema,
  (actor, input) => settingsService.update(actor, input),
  { permission: "settings:manage", success: "Settings saved." },
);
