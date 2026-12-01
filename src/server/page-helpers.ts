import "server-only";
import { notFound } from "next/navigation";
import { ForbiddenError, NotFoundError } from "@/domain/errors";

/** Page helper: turns service NotFound/Forbidden errors into a 404 page. */
export async function orNotFound<T>(promise: Promise<T>): Promise<T> {
  try {
    return await promise;
  } catch (e) {
    if (e instanceof NotFoundError || e instanceof ForbiddenError) notFound();
    throw e;
  }
}
