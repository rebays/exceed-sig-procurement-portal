import "server-only";
import { and, count, desc, eq, ilike, inArray, or, type SQL } from "drizzle-orm";
import type { DbOrTx } from "@/db/client";
import { quoteEvents, quoteItems, quotes, users } from "@/db/schema";
import type { QuoteStatus } from "@/domain/quote-state";
import { containsPattern } from "./like";

export type NewQuote = typeof quotes.$inferInsert;
export type NewQuoteItem = typeof quoteItems.$inferInsert;
export type NewQuoteEvent = typeof quoteEvents.$inferInsert;

export type QuoteFilter = {
  createdById?: string;
  statuses?: QuoteStatus[];
  q?: string;
  page: number;
  pageSize: number;
};

const personColumns = { id: true, name: true, email: true, department: true, position: true } as const;

export const quotesRepo = {
  async insert(db: DbOrTx, data: NewQuote) {
    const [row] = await db.insert(quotes).values(data).returning();
    return row;
  },

  async insertItems(db: DbOrTx, items: NewQuoteItem[]) {
    if (items.length) await db.insert(quoteItems).values(items);
  },

  async insertEvent(db: DbOrTx, event: NewQuoteEvent) {
    await db.insert(quoteEvents).values(event);
  },

  findById(db: DbOrTx, id: string) {
    return db.query.quotes.findFirst({ where: eq(quotes.id, id) });
  },

  findItems(db: DbOrTx, quoteId: string) {
    return db.query.quoteItems.findMany({
      where: eq(quoteItems.quoteId, quoteId),
      orderBy: (i, { asc }) => [asc(i.position)],
    });
  },

  findDetail(db: DbOrTx, id: string) {
    return db.query.quotes.findFirst({
      where: eq(quotes.id, id),
      with: {
        items: { orderBy: (i, { asc }) => [asc(i.position)] },
        events: {
          orderBy: (e, { asc }) => [asc(e.createdAt), asc(e.id)],
          with: { actor: { columns: { name: true, role: true } } },
        },
        createdBy: { columns: personColumns },
        decidedBy: { columns: personColumns },
        order: { columns: { id: true, reference: true, status: true } },
      },
    });
  },

  async list(db: DbOrTx, f: QuoteFilter) {
    const conditions: SQL[] = [];
    if (f.createdById) conditions.push(eq(quotes.createdById, f.createdById));
    if (f.statuses?.length) conditions.push(inArray(quotes.status, f.statuses));
    if (f.q) {
      const term = containsPattern(f.q);
      conditions.push(or(ilike(quotes.reference, term), ilike(quotes.title, term), ilike(users.name, term))!);
    }
    const where = conditions.length ? and(...conditions) : undefined;
    const [rows, [{ total }]] = await Promise.all([
      db
        .select({ quote: quotes, createdByName: users.name, createdByDepartment: users.department })
        .from(quotes)
        .innerJoin(users, eq(quotes.createdById, users.id))
        .where(where)
        .orderBy(desc(quotes.createdAt))
        .limit(f.pageSize)
        .offset((f.page - 1) * f.pageSize),
      db.select({ total: count() }).from(quotes).innerJoin(users, eq(quotes.createdById, users.id)).where(where),
    ]);
    return {
      rows: rows.map((r) => ({ ...r.quote, createdByName: r.createdByName, createdByDepartment: r.createdByDepartment })),
      total,
    };
  },

  /**
   * Status-guarded update: only succeeds while the quote is still in `from`.
   * Returns the updated row, or undefined if it was changed concurrently.
   */
  async transition(db: DbOrTx, id: string, from: QuoteStatus, patch: Partial<NewQuote> & { status: QuoteStatus }) {
    const [row] = await db
      .update(quotes)
      .set(patch)
      .where(and(eq(quotes.id, id), eq(quotes.status, from)))
      .returning();
    return row;
  },

  async countByStatus(db: DbOrTx, createdById?: string) {
    const rows = await db
      .select({ status: quotes.status, n: count() })
      .from(quotes)
      .where(createdById ? eq(quotes.createdById, createdById) : undefined)
      .groupBy(quotes.status);
    return Object.fromEntries(rows.map((r) => [r.status, r.n])) as Partial<Record<QuoteStatus, number>>;
  },
};
