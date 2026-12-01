import "server-only";
import { can } from "@/domain/roles";
import { QUOTE_STATUS_LABEL } from "@/domain/quote-state";
import { ORDER_STATUS_LABEL } from "@/domain/order-state";
import { formatMoney } from "@/domain/money";
import { catalogueService } from "./catalogue.service";
import { quoteService } from "./quote.service";
import { orderService } from "./order.service";
import type { Actor } from "@/server/auth/session";

export type SearchHit = { id: string; label: string; sublabel: string; href: string };
export type SearchResults = { products: SearchHit[]; quotes: SearchHit[]; orders: SearchHit[] };

const LIMIT = 5;

/**
 * Global search for the command palette. Delegates to the existing services so
 * role scoping (officers see only their own quotes/orders) is enforced as usual.
 */
export const searchService = {
  async global(actor: Actor, rawQuery: string): Promise<SearchResults> {
    const q = rawQuery.trim().slice(0, 100);
    if (q.length < 2) return { products: [], quotes: [], orders: [] };

    const [products, quotes, orders] = await Promise.all([
      can(actor.role, "catalogue:read")
        ? catalogueService.listProducts(actor, { q, pageSize: LIMIT })
        : Promise.resolve({ rows: [] }),
      quoteService.list(actor, { q }),
      orderService.list(actor, { q }),
    ]);

    return {
      products: products.rows.slice(0, LIMIT).map((p) => ({
        id: p.id,
        label: p.name,
        sublabel: `${p.brand} · ${formatMoney(p.unitPriceCents)}`,
        href: `/catalogue/${p.slug}`,
      })),
      quotes: quotes.rows.slice(0, LIMIT).map((r) => ({
        id: r.id,
        label: `${r.reference} · ${r.title}`,
        sublabel: `${QUOTE_STATUS_LABEL[r.displayStatus]} · ${formatMoney(r.totalCents)}`,
        href: `/quotes/${r.id}`,
      })),
      orders: orders.rows.slice(0, LIMIT).map((o) => ({
        id: o.id,
        label: `${o.reference} · ${o.quoteTitle}`,
        sublabel: `${ORDER_STATUS_LABEL[o.status]} · ${formatMoney(o.totalCents)}`,
        href: `/orders/${o.id}`,
      })),
    };
  },
};
