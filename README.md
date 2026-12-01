# SIG ICT e-Catalogue & Procurement Portal

A secure web portal built by **Exceed Enterprise Limited** for the **Solomon Islands Government ICT Services Department**. Authorised ICT officers browse a catalogue of ICT products supplied through Harvey Norman, build a cart, generate priced quotations for internal approval, submit approved quotes as purchase orders and track them to delivery.

## Features

| Requirement | How it is delivered |
|---|---|
| Exclusive, secure access | Email + password sign-in (Auth.js), **no self-registration**. Admins create accounts, and only allow-listed email domains (default `gov.sb`, `exceed.com.sb`) can sign in. Accounts lock for 15 minutes after 5 failed attempts (counted atomically, with generic error messages that don't reveal which emails exist). Users with a temporary password must change it at first sign-in. Every request re-checks the user's role and active status in the database. |
| Comprehensive ICT catalogue | Categories, search, sort and pagination. Admins manage products and categories and can bulk import/update from CSV (`/admin/import`). |
| Specifications, images, pricing | Key/value spec sheets, product images, SBD pricing and stock availability. |
| Shopping cart | Server-side cart per user (survives sign-out and works across devices). |
| Automatic cost calculation | Line totals, subtotal, GST (configurable, default 10%) and grand total. All money is stored as integer cents. |
| Quotation generation | `QT-YYYY-NNNN` references with prices frozen at generation, a 30-day validity period (configurable), and a downloadable PDF with approval signature block. |
| Internal approval | Approving Officers approve or reject (with a reason). Approvers can never approve their own requests. |
| Order submission & tracking | An approved quote becomes an `ORD-YYYY-NNNN` purchase order. Exceed admins move it through Submitted → Processing → Ordered from Harvey Norman → Shipped → Delivered (or Cancelled), with a full timeline. |
| Fast quoting | Quantity steppers on catalogue cards, a slide-out cart drawer on every page, auto-suggested quote titles, one-click **Generate & submit for approval** (or save as draft) and **Reorder** from any past quote |
| Modern interface | Floating collapsible sidebar, Ctrl+K command palette (search products, quotes, orders), light/dark/system themes, toast notifications, approver quick-review panel, one-click "next step" order fulfilment |
| Email notifications | New order → Exceed administrators; every fulfilment step → the requesting officer; quote submitted → approving officers; approved/rejected → the officer. Delivered via SMTP with a database outbox and automatic retries (see below) |
| Accountability | Append-only audit log of sign-ins, catalogue, user, settings, quote and order changes (`/admin/audit`). |

### Roles

| Role | Can |
|---|---|
| **ICT Officer** | Browse, cart, generate and submit quotes, submit approved quotes as orders, track own orders |
| **Approving Officer** | Everything an officer can, plus view all quotes and orders and approve or reject others' quotes |
| **Exceed Administrator** | Manage products, categories, CSV import, users and settings; fulfil orders; view the audit log |

## Tech stack

Next.js 16 (App Router, Server Actions, `proxy.ts`), React 19, TypeScript, Tailwind CSS 4, Radix UI, cmdk, sonner, next-themes, lucide icons, Neon Postgres with Drizzle ORM (WebSocket `Pool` driver for transactions), Auth.js v5, Zod 4, `@react-pdf/renderer`, Vitest.

## Getting started

```bash
npm install
cp .env.example .env.local      # then fill in DATABASE_URL and AUTH_SECRET
npm run db:migrate              # create tables in Neon
npm run db:seed                 # sample catalogue, settings, demo users
npm run dev                     # http://localhost:3000
```

For local testing, set `SEED_DEMO_USERS=true` and choose a `SEED_PASSWORD` in `.env.local`. The seed then creates these demo accounts (it refuses to when `NODE_ENV=production`):

| Email | Role |
|---|---|
| `officer@ict.gov.sb` | ICT Officer |
| `approver@ict.gov.sb` | Approving Officer |
| `admin@exceed.com.sb` | Exceed Administrator |

> **Before go-live:** deactivate or delete the demo accounts, create real accounts with `npm run user:create -- --email ... --name "..." --role ADMIN --password "..."`, and replace the sample catalogue (indicative prices) with the current Harvey Norman price list via CSV import.

### Environment variables

| Name | Purpose |
|---|---|
| `DATABASE_URL` | Neon Postgres connection string |
| `AUTH_SECRET` | Secret for signing session tokens (`npx auth secret`) |
| `AUTH_TRUST_HOST` | `true` when not hosted on Vercel |
| `ALLOWED_EMAIL_DOMAINS` | Initial allow-list, seeded into settings (editable in `/admin/settings`) |
| `APP_URL` | Public URL of the portal, used in email links |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM` | Outgoing mail server for notifications |
| `EMAIL_TRANSPORT` | `console` to log emails instead of sending (testing) |
| `CRON_SECRET` | Secret for the `/api/cron/email` retry endpoint |
| `SEED_DEMO_USERS` | `true` to create the demo accounts (local testing only) |
| `SEED_PASSWORD` | Password for the demo accounts |

## Email notifications

| Event | Recipients |
|---|---|
| Quote submitted for approval | All active Approving Officers (except the requester) |
| Quote approved / rejected | The requesting officer (with the approver's comment or reason) |
| Purchase order submitted | All active Exceed Administrators |
| Order processing / ordered from Harvey Norman / shipped / delivered / cancelled | The requesting officer (with supplier ref, tracking number or reason) |

**How delivery works.** Emails are written to the `email_outbox` table in the same database transaction as the change, so a notification can never be lost or sent for a change that was rolled back. They are sent straight after the request completes; if the mail server is unavailable they are retried after 1, 5, 15, 60 and 360 minutes, then marked *Failed*. Administrators can see every email and retry failed ones under **Administration → Email log**.

**Setup.** Add your SMTP details to the environment (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM`, `APP_URL`). For Microsoft 365 use `smtp.office365.com`, port 587, with a mailbox that has SMTP AUTH enabled. Until SMTP is configured, notifications are queued but not sent, and go out automatically once it is. For local testing set `EMAIL_TRANSPORT=console` to print emails to the server log.

**Retries when the portal is idle.** Retries also run whenever someone uses the portal. To guarantee them, schedule one of these every 5 minutes:

- `GET /api/cron/email` with header `Authorization: Bearer $CRON_SECRET` (set `CRON_SECRET`; Vercel Cron sends this automatically), or
- `npm run email:process` (e.g. Windows Task Scheduler or cron).

## Scripts

| Script | Description |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm run typecheck` / `lint` / `test` | Quality checks (Vitest unit tests for pricing, state machines, policies, CSV parsing) |
| `npm run db:generate` | Generate a migration after editing `src/db/schema.ts` |
| `npm run db:migrate` | Apply migrations |
| `npm run db:seed` | Idempotent seed |
| `npm run user:create` | Create or reset a user from the CLI |
| `npm run email:process` | Send queued notification emails and due retries |

## Architecture

```
src/
  domain/          Pure business rules: money, pricing/GST, quote & order state machines,
                   roles/permissions, references, zod schemas. No I/O. Unit-tested.
  db/              Drizzle schema and lazy Neon client
  server/
    repositories/  The only layer that queries tables
    services/      Use cases: authorisation, transactions, state transitions, audit logging
    authz/         Resource policies (ownership, segregation of duties)
    auth/          Auth.js config, session → Actor resolution
    actions/       Thin 'use server' wrappers (zod validation → service → ActionResult)
    pdf/           Quotation PDF document
  app/             Pages (read via services, mutate via actions), PDF route, Auth.js route
  components/      UI primitives, ActionForm (useActionState wrapper), status badges
  proxy.ts         Redirects anonymous visitors to /login (defence in depth only)
```

Key design decisions:

- **Price snapshots.** `quote_items` copy name, SKU, specs and unit price, and quotes store the GST rate used. Later catalogue or settings changes never alter an issued quote.
- **Status-guarded transitions.** Every status change is `UPDATE … WHERE status = <expected>` inside a transaction, together with a history event and an audit entry. Concurrent approvals and updates can't both succeed.
- **Gapless references.** These are per-year counters incremented in the same transaction as the insert.
- **Lazy expiry.** Quotes past their validity date are marked expired when next read or acted on, so no cron job is needed.

## Deployment

Works on any Node 20+ host (Vercel, Azure App Service, a VM with `npm run build && npm start`). Set the environment variables above, run `npm run db:migrate` against production, then create the first administrator with `npm run user:create`.
