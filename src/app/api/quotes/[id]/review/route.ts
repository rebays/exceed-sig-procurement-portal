import { getActor } from "@/server/auth/session";
import { quoteService } from "@/server/services/quote.service";
import { AppError } from "@/domain/errors";

export const dynamic = "force-dynamic";

export type QuoteReviewPayload = {
  id: string;
  reference: string;
  title: string;
  status: string;
  justification: string | null;
  costCentre: string | null;
  validUntil: string;
  submittedAt: string | null;
  subtotalCents: number;
  gstCents: number;
  totalCents: number;
  gstBps: number;
  requester: { name: string; department: string | null; position: string | null };
  items: { id: string; name: string; brand: string; sku: string; quantity: number; unitPriceCents: number; lineTotalCents: number }[];
  canDecide: boolean;
};

/** GET /api/quotes/:id/review — compact quote summary for the approver quick-review panel. */
export async function GET(_req: Request, { params }: RouteContext<"/api/quotes/[id]/review">) {
  const actor = await getActor();
  if (!actor) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (actor.mustChangePassword) return Response.json({ error: "Change your password first" }, { status: 403 });
  const { id } = await params;

  try {
    const { quote, permissions } = await quoteService.get(actor, id);
    const payload: QuoteReviewPayload = {
      id: quote.id,
      reference: quote.reference,
      title: quote.title,
      status: quote.status,
      justification: quote.justification,
      costCentre: quote.costCentre,
      validUntil: quote.validUntil.toISOString(),
      submittedAt: quote.submittedAt?.toISOString() ?? null,
      subtotalCents: quote.subtotalCents,
      gstCents: quote.gstCents,
      totalCents: quote.totalCents,
      gstBps: quote.gstBps,
      requester: {
        name: quote.createdBy.name,
        department: quote.createdBy.department,
        position: quote.createdBy.position,
      },
      items: quote.items.map((i) => ({
        id: i.id,
        name: i.name,
        brand: i.brand,
        sku: i.sku,
        quantity: i.quantity,
        unitPriceCents: i.unitPriceCents,
        lineTotalCents: i.lineTotalCents,
      })),
      canDecide: permissions.decide,
    };
    return Response.json(payload, { headers: { "Cache-Control": "private, no-store" } });
  } catch (e) {
    if (e instanceof AppError && (e.code === "NOT_FOUND" || e.code === "FORBIDDEN")) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }
    throw e;
  }
}
