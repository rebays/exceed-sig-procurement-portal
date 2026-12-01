import "server-only";
import { and, count, desc, eq, ilike, inArray, or, sum, type SQL } from "drizzle-orm";
import type { DbOrTx } from "@/db/client";
import { orderEvents, orders, quotes, users } from "@/db/schema";
import type { OrderStatus } from "@/domain/order-state";
import { containsPattern } from "./like";

export type NewOrder = typeof orders.$inferInsert;
export type NewOrderEvent = typeof orderEvents.$inferInsert;

export type OrderFilter = {
  createdById?: string;
  statuses?: OrderStatus[];
  q?: string;
  page: number;
  pageSize: number;
};

export const ordersRepo = {
  async insert(db: DbOrTx, data: NewOrder) {
    const [row] = await db.insert(orders).values(data).returning();
    return row;
  },

  async insertEvent(db: DbOrTx, event: NewOrderEvent) {
    await db.insert(orderEvents).values(event);
  },

  findById(db: DbOrTx, id: string) {
    return db.query.orders.findFirst({ where: eq(orders.id, id) });
  },

  findDetail(db: DbOrTx, id: string) {
    return db.query.orders.findFirst({
      where: eq(orders.id, id),
      with: {
        createdBy: { columns: { id: true, name: true, email: true, department: true, position: true } },
        events: {
          orderBy: (e, { asc }) => [asc(e.createdAt), asc(e.id)],
          with: { actor: { columns: { name: true, role: true } } },
        },
        quote: {
          with: {
            items: { orderBy: (i, { asc }) => [asc(i.position)] },
            decidedBy: { columns: { name: true, position: true } },
          },
        },
      },
    });
  },

  async list(db: DbOrTx, f: OrderFilter) {
    const conditions: SQL[] = [];
    if (f.createdById) conditions.push(eq(orders.createdById, f.createdById));
    if (f.statuses?.length) conditions.push(inArray(orders.status, f.statuses));
    if (f.q) {
      const term = containsPattern(f.q);
      conditions.push(
        or(ilike(orders.reference, term), ilike(quotes.reference, term), ilike(quotes.title, term), ilike(users.name, term))!,
      );
    }
    const where = conditions.length ? and(...conditions) : undefined;
    const [rows, [{ total }]] = await Promise.all([
      db
        .select({
          order: orders,
          quoteReference: quotes.reference,
          quoteTitle: quotes.title,
          createdByName: users.name,
          createdByDepartment: users.department,
        })
        .from(orders)
        .innerJoin(quotes, eq(orders.quoteId, quotes.id))
        .innerJoin(users, eq(orders.createdById, users.id))
        .where(where)
        .orderBy(desc(orders.createdAt))
        .limit(f.pageSize)
        .offset((f.page - 1) * f.pageSize),
      db
        .select({ total: count() })
        .from(orders)
        .innerJoin(quotes, eq(orders.quoteId, quotes.id))
        .innerJoin(users, eq(orders.createdById, users.id))
        .where(where),
    ]);
    return {
      rows: rows.map((r) => ({
        ...r.order,
        quoteReference: r.quoteReference,
        quoteTitle: r.quoteTitle,
        createdByName: r.createdByName,
        createdByDepartment: r.createdByDepartment,
      })),
      total,
    };
  },

  /** Status-guarded update; returns undefined if the order changed concurrently. */
  async transition(db: DbOrTx, id: string, from: OrderStatus, patch: Partial<NewOrder> & { status: OrderStatus }) {
    const [row] = await db
      .update(orders)
      .set(patch)
      .where(and(eq(orders.id, id), eq(orders.status, from)))
      .returning();
    return row;
  },

  async statsByStatus(db: DbOrTx, createdById?: string) {
    const rows = await db
      .select({ status: orders.status, n: count(), total: sum(orders.totalCents) })
      .from(orders)
      .where(createdById ? eq(orders.createdById, createdById) : undefined)
      .groupBy(orders.status);
    return rows.map((r) => ({ status: r.status, count: r.n, totalCents: Number(r.total ?? 0) }));
  },
};
