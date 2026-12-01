import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock, Mail, XCircle } from "lucide-react";
import { requirePagePermission } from "@/server/auth/session";
import { emailService } from "@/server/services/email.service";
import type { EmailStatus } from "@/server/repositories/email-outbox.repo";
import { Alert, Badge, Card, EmptyState, PageHeader, Pagination, Stat, Table, td, th, tr, withParams } from "@/components/ui";
import { cn, formatDateTime, pageParam, param } from "@/lib/utils";
import { RetryEmailButton } from "./retry-button";

export const metadata: Metadata = { title: "Email notifications" };

const STATUSES: EmailStatus[] = ["PENDING", "SENDING", "SENT", "FAILED"];
const TONE: Record<EmailStatus, "warning" | "info" | "success" | "danger"> = {
  PENDING: "warning",
  SENDING: "info",
  SENT: "success",
  FAILED: "danger",
};
const LABEL: Record<EmailStatus, string> = { PENDING: "Queued", SENDING: "Sending", SENT: "Sent", FAILED: "Failed" };

export default async function EmailsPage({ searchParams }: PageProps<"/admin/emails">) {
  const actor = await requirePagePermission("settings:manage");
  const sp = await searchParams;
  const statusRaw = param(sp.status);
  const status = STATUSES.includes(statusRaw as EmailStatus) ? (statusRaw as EmailStatus) : undefined;
  const page = pageParam(sp.page);
  const { rows, counts, pageCount, mode } = await emailService.list(actor, { status, page });

  const tab = (s: EmailStatus | undefined, label: string, n?: number) => (
    <Link
      key={s ?? "all"}
      href={withParams("/admin/emails", { status: s })}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium",
        status === s ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface text-muted hover:text-foreground",
      )}
    >
      {label}
      {n !== undefined && <span className="opacity-70">{n}</span>}
    </Link>
  );

  return (
    <>
      <PageHeader
        title="Email notifications"
        description="Every notification is queued with the change that caused it, sent straight away and retried automatically if the mail server is unavailable."
      />

      {mode === "disabled" && (
        <Alert tone="warning" icon={AlertTriangle} className="mb-6" title="Email sending is not configured">
          Notifications are being queued but not sent. Set <code>SMTP_HOST</code>, <code>SMTP_USER</code>,{" "}
          <code>SMTP_PASSWORD</code> and <code>EMAIL_FROM</code> in the server environment; queued emails will then go out
          automatically.
        </Alert>
      )}
      {mode === "console" && (
        <Alert tone="info" icon={Mail} className="mb-6" title="Test mode">
          EMAIL_TRANSPORT=console: emails are written to the server log instead of being sent.
        </Alert>
      )}

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={Clock} tone="warning" label="Queued" value={counts.PENDING ?? 0} href="/admin/emails?status=PENDING" />
        <Stat icon={Mail} label="Sending" value={counts.SENDING ?? 0} />
        <Stat icon={CheckCircle2} tone="success" label="Sent" value={counts.SENT ?? 0} href="/admin/emails?status=SENT" />
        <Stat icon={XCircle} tone="danger" label="Failed" value={counts.FAILED ?? 0} href="/admin/emails?status=FAILED" />
      </div>

      <Card>
        <div className="flex flex-wrap gap-2 border-b border-border p-4">
          {tab(undefined, "All")}
          {STATUSES.map((s) => tab(s, LABEL[s], counts[s] ?? 0))}
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={Mail} title="No emails" description="Notifications appear here as quotes and orders move through the workflow." />
        ) : (
          <Table>
            <thead>
              <tr>
                <th className={th}>Queued</th>
                <th className={th}>To</th>
                <th className={th}>Subject</th>
                <th className={th}>Status</th>
                <th className={th}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id} className={tr}>
                  <td className={`${td} whitespace-nowrap`}>{formatDateTime(e.createdAt)}</td>
                  <td className={td}>
                    {e.toName ?? e.toEmail}
                    {e.toName && <p className="text-xs text-muted">{e.toEmail}</p>}
                  </td>
                  <td className={td}>
                    {e.subject}
                    <p className="font-mono text-xs text-muted">{e.event}</p>
                  </td>
                  <td className={td}>
                    <Badge tone={TONE[e.status]} dot>
                      {LABEL[e.status]}
                    </Badge>
                    <p className="mt-1 text-xs text-muted">
                      {e.status === "SENT"
                        ? formatDateTime(e.sentAt)
                        : e.attempts > 0
                          ? `${e.attempts} attempt${e.attempts === 1 ? "" : "s"}${e.status === "PENDING" ? ` · next ${formatDateTime(e.nextAttemptAt)}` : ""}`
                          : null}
                    </p>
                    {e.lastError && e.status !== "SENT" && (
                      <p className="mt-1 max-w-xs truncate text-xs text-danger" title={e.lastError}>
                        {e.lastError}
                      </p>
                    )}
                  </td>
                  <td className={`${td} text-right`}>{e.status === "FAILED" && <RetryEmailButton id={e.id} />}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <Pagination page={page} pageCount={pageCount} hrefFor={(n) => withParams("/admin/emails", { status, page: n })} />
      </Card>
    </>
  );
}
