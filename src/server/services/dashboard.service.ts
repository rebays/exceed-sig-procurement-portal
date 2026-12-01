import "server-only";
import { db } from "@/db/client";
import { quotesRepo } from "@/server/repositories/quotes.repo";
import { ordersRepo } from "@/server/repositories/orders.repo";
import { can } from "@/domain/roles";
import type { Actor } from "@/server/auth/session";

const OPEN_ORDER_STATUSES = new Set(["SUBMITTED", "PROCESSING", "ORDERED_FROM_SUPPLIER", "SHIPPED"]);

export const dashboardService = {
  async summary(actor: Actor) {
    const scopeToSelf = !can(actor.role, "quote:read:all");
    const createdById = scopeToSelf ? actor.id : undefined;

    const [quoteCounts, orderStats, recentQuotes, recentOrders] = await Promise.all([
      quotesRepo.countByStatus(db, createdById),
      ordersRepo.statsByStatus(db, createdById),
      quotesRepo.list(db, { createdById: actor.role === "ADMIN" ? undefined : actor.id, page: 1, pageSize: 5 }),
      ordersRepo.list(db, { createdById, page: 1, pageSize: 5 }),
    ]);

    const openOrders = orderStats.filter((s) => OPEN_ORDER_STATUSES.has(s.status));
    const delivered = orderStats.find((s) => s.status === "DELIVERED");
    const committed = orderStats.filter((s) => s.status !== "CANCELLED");

    return {
      scopeToSelf,
      quotes: {
        draft: quoteCounts.DRAFT ?? 0,
        pending: quoteCounts.PENDING_APPROVAL ?? 0,
        approved: quoteCounts.APPROVED ?? 0,
        rejected: quoteCounts.REJECTED ?? 0,
      },
      orders: {
        open: openOrders.reduce((n, s) => n + s.count, 0),
        awaitingFulfilment: orderStats.find((s) => s.status === "SUBMITTED")?.count ?? 0,
        delivered: delivered?.count ?? 0,
        committedCents: committed.reduce((n, s) => n + s.totalCents, 0),
      },
      recentQuotes: recentQuotes.rows,
      recentOrders: recentOrders.rows,
    };
  },
};
