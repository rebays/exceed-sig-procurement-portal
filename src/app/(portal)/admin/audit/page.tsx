import type { Metadata } from "next";
import { requirePagePermission } from "@/server/auth/session";
import { auditService } from "@/server/services/audit.service";
import { Button, Card, EmptyState, Input, PageHeader, Pagination, Table, td, th, withParams } from "@/components/ui";
import { AutoSubmitSelect } from "@/components/auto-submit-select";
import { formatDateTime, pageParam, param } from "@/lib/utils";

export const metadata: Metadata = { title: "Audit log" };

const ENTITY_TYPES = ["auth", "user", "product", "category", "import", "quote", "order", "settings"];

export default async function AuditPage({ searchParams }: PageProps<"/admin/audit">) {
  const actor = await requirePagePermission("audit:read");
  const sp = await searchParams;
  const q = param(sp.q) ?? "";
  const type = ENTITY_TYPES.includes(param(sp.type) ?? "") ? param(sp.type) : undefined;
  const page = pageParam(sp.page);
  const { rows, total } = await auditService.list(actor, { q, entityType: type, page });
  const pageCount = Math.max(1, Math.ceil(total / 50));

  return (
    <>
      <PageHeader title="Audit log" description="Append-only record of sign-ins, catalogue changes, approvals and order updates." />
      <Card>
        <form className="flex flex-wrap gap-2 border-b border-border p-4" role="search">
          <Input name="q" defaultValue={q} placeholder="Search action, user email or record id…" aria-label="Search" className="min-w-0 flex-1 basis-60" />
          <AutoSubmitSelect name="type" defaultValue={type ?? ""} aria-label="Type" className="w-auto">
            <option value="">All types</option>
            {ENTITY_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </AutoSubmitSelect>
          <Button type="submit" variant="secondary">
            Filter
          </Button>
        </form>
        {rows.length === 0 ? (
          <EmptyState title="No entries" />
        ) : (
          <Table>
            <thead>
              <tr>
                <th className={th}>When</th>
                <th className={th}>User</th>
                <th className={th}>Action</th>
                <th className={th}>Details</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className={`${td} whitespace-nowrap`}>{formatDateTime(r.at)}</td>
                  <td className={td}>{r.actorEmail ?? "System"}</td>
                  <td className={`${td} font-mono text-xs`}>{r.action}</td>
                  <td className={`${td} max-w-md`}>
                    <code className="block break-all text-xs text-muted">
                      {r.metadata ? JSON.stringify(r.metadata) : r.entityId ?? ""}
                    </code>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <Pagination page={page} pageCount={pageCount} hrefFor={(n) => withParams("/admin/audit", { q, type, page: n })} />
      </Card>
    </>
  );
}
