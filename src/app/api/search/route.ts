import { getActor } from "@/server/auth/session";
import { searchService } from "@/server/services/search.service";

export const dynamic = "force-dynamic";

/**
 * GET /api/search?q= — command palette search. A route handler (not a server
 * action) so the client can abort stale requests while the user types.
 */
export async function GET(request: Request) {
  const actor = await getActor();
  if (!actor) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (actor.mustChangePassword) return Response.json({ error: "Change your password first" }, { status: 403 });

  const q = new URL(request.url).searchParams.get("q") ?? "";
  const results = await searchService.global(actor, q);
  return Response.json(results, { headers: { "Cache-Control": "private, no-store" } });
}
