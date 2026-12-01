import "server-only";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { after } from "next/server";
import { redirect, unstable_rethrow } from "next/navigation";
import { AppError, type ErrorCode } from "@/domain/errors";
import { can, type Permission } from "@/domain/roles";
import { requireActor, type Actor } from "@/server/auth/session";
import { emailService } from "@/server/services/email.service";

export type ActionResult<T = unknown> =
  | { ok: true; data: T; message?: string }
  | { ok: false; code: ErrorCode; error: string; fieldErrors?: Record<string, string[]> };

type ActionOptions<R> = {
  permission?: Permission;
  /** Message shown to the user on success. */
  success?: string | ((result: R) => string);
  /** Redirect after a successful mutation (e.g. to the newly created record). */
  redirectTo?: (result: R) => string;
  /** Only the change-password action may run while a temporary password is in use. */
  allowPasswordChange?: boolean;
};

/** Cookie name shared with <FlashToaster> (src/components/providers.tsx). */
const FLASH_COOKIE = "flash";

type Handler<S extends z.ZodType, R> = (actor: Actor, input: z.output<S>) => Promise<R>;

function formDataToObject(fd: FormData): Record<string, unknown> {
  const obj: Record<string, unknown> = {};
  for (const [key, value] of fd.entries()) {
    if (key.startsWith("$ACTION")) continue;
    obj[key] = value;
  }
  return obj;
}

async function run<S extends z.ZodType, R>(
  schema: S,
  raw: unknown,
  handler: Handler<S, R>,
  opts: ActionOptions<R>,
): Promise<ActionResult<R>> {
  let redirectUrl: string | undefined;
  let result: ActionResult<R>;
  try {
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      const flat = z.flattenError(parsed.error);
      return {
        ok: false,
        code: "VALIDATION",
        error: flat.formErrors[0] ?? "Please correct the highlighted fields.",
        fieldErrors: flat.fieldErrors as Record<string, string[]>,
      };
    }
    const actor = await requireActor();
    if (actor.mustChangePassword && !opts.allowPasswordChange) {
      return { ok: false, code: "FORBIDDEN", error: "Please change your temporary password before continuing." };
    }
    if (opts.permission && !can(actor.role, opts.permission)) {
      return { ok: false, code: "FORBIDDEN", error: "You do not have permission to perform this action." };
    }
    const data = await handler(actor, parsed.data);
    // Every page in the portal is per-user and dynamic; refresh the whole tree.
    revalidatePath("/", "layout");
    // Deliver any notification emails this change queued, without delaying the response.
    after(() => emailService.processDue().catch((e) => console.error("[email] worker error", e)));
    const message = typeof opts.success === "function" ? opts.success(data) : opts.success;
    redirectUrl = opts.redirectTo?.(data);
    result = { ok: true, data, message };
  } catch (e) {
    unstable_rethrow(e); // let Next.js redirect()/notFound() through
    if (e instanceof AppError) {
      return { ok: false, code: e.code, error: e.message, fieldErrors: e.fieldErrors };
    }
    console.error("[action] unexpected error", e);
    return { ok: false, code: "INTERNAL", error: "Something went wrong. Please try again or contact support." };
  }
  if (redirectUrl) {
    // The client never receives `result` after a redirect, so carry the
    // success message in a short-lived cookie that <FlashToaster> displays.
    if (result.ok && result.message) {
      (await cookies()).set(FLASH_COOKIE, JSON.stringify({ type: "success", message: result.message }), {
        path: "/",
        maxAge: 15,
        sameSite: "lax",
      });
    }
    redirect(redirectUrl);
  }
  return result;
}

/** Server action for forms / useActionState: `(prevState, formData) => result`. */
export function createFormAction<S extends z.ZodType, R>(schema: S, handler: Handler<S, R>, opts: ActionOptions<R> = {}) {
  return async (_prev: ActionResult<R> | null, formData: FormData): Promise<ActionResult<R>> =>
    run(schema, formDataToObject(formData), handler, opts);
}
