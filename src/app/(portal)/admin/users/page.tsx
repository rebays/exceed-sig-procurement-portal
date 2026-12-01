import type { Metadata } from "next";
import Link from "next/link";
import { requirePagePermission } from "@/server/auth/session";
import { userService } from "@/server/services/user.service";
import { ROLE_LABEL } from "@/domain/roles";
import { Alert, Badge, Card, LinkButton, PageHeader, Table, td, th } from "@/components/ui";
import { formatDateTime, param } from "@/lib/utils";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage({ searchParams }: PageProps<"/admin/users">) {
  const actor = await requirePagePermission("user:manage");
  const sp = await searchParams;
  const users = await userService.list(actor);
  return (
    <>
      <PageHeader
        title="Users"
        description="Only accounts created here can sign in. New users must change their temporary password at first sign-in."
        actions={<LinkButton href="/admin/users/new">Add user</LinkButton>}
      />
      {param(sp.created) === "1" && (
        <Alert tone="success" className="mb-4">
          User created. Share the temporary password with them securely.
        </Alert>
      )}
      <Card>
        <Table>
          <thead>
            <tr>
              <th className={th}>Name</th>
              <th className={th}>Role</th>
              <th className={th}>Department</th>
              <th className={th}>Last sign-in</th>
              <th className={th}>Status</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className={u.isActive ? undefined : "text-muted"}>
                <td className={td}>
                  <Link href={`/admin/users/${u.id}`} className="font-medium text-primary hover:underline">
                    {u.name}
                  </Link>
                  <p className="text-xs text-muted">{u.email}</p>
                </td>
                <td className={td}>{ROLE_LABEL[u.role]}</td>
                <td className={td}>
                  {u.department ?? "—"}
                  {u.position && <p className="text-xs text-muted">{u.position}</p>}
                </td>
                <td className={td}>{formatDateTime(u.lastLoginAt)}</td>
                <td className={td}>
                  <div className="flex flex-wrap gap-1">
                    {u.isActive ? <Badge tone="success">Active</Badge> : <Badge>Deactivated</Badge>}
                    {u.isLocked && <Badge tone="danger">Locked</Badge>}
                    {u.mustChangePassword && <Badge tone="warning">Temp password</Badge>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
