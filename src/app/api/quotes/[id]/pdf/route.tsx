import { renderToBuffer } from "@react-pdf/renderer";
import { getActor } from "@/server/auth/session";
import { quoteService } from "@/server/services/quote.service";
import { QuoteDocument } from "@/server/pdf/quote-document";
import { AppError } from "@/domain/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: RouteContext<"/api/quotes/[id]/pdf">) {
  const actor = await getActor();
  if (!actor) return new Response("Unauthorized", { status: 401 });
  if (actor.mustChangePassword) return new Response("Change your temporary password first", { status: 403 });
  const { id } = await params;

  try {
    const quote = await quoteService.getForDocument(actor, id);
    const buffer = await renderToBuffer(<QuoteDocument q={quote} />);
    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${quote.reference}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (e) {
    if (e instanceof AppError && (e.code === "NOT_FOUND" || e.code === "FORBIDDEN")) {
      return new Response("Not found", { status: 404 });
    }
    throw e;
  }
}
