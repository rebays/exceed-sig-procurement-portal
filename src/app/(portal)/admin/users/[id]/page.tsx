import type { Metadata } from "next";
import Link from "next/link";
import { requirePagePermission } from "@/server/auth/session";
import { userService } from "@/server/services/user.service";
import { orNotFound } from "@/server/page-helpers";
import { Card, CardHeader, PageHeader } from "@/components/ui";
import { formatDateTime } from "@/lib/utils";
import { EditUserForm, ResetPasswordForm } from "../user-forms";

export const metadata: Metadata = { title: "Edit user" };

export default async function EditUserPage({ params }: PageProps<"/admin/users/[id]">) {
  const actor = await requirePagePermission("user:manage");
  const { id } = await params;
  const user = await orNotFound(userService.get(actor, id));
  return (
    <>
      <PageHeader
        eyebrow={
          <Link href="/admin/users" className="hover:underline">
            ← Users
          </Link>
        }
        title={user.name}
        description={`${user.email} · created ${formatDateTime(user.createdAt)} · last sign-in ${formatDateTime(user.lastLoginAt)}`}
      />
      <div className="space-y-6">
        <Card>
          <CardHeader title="Profile & access" />
          <div className="p-5">
            <EditUserForm user={user} isSelf={user.id === actor.id} />
          </div>
        </Card>
        <Card>
          <CardHeader
            title="Reset password"
            description={user.isLocked ? "This account is currently locked after failed sign-in attempts." : undefined}
          />
          <div className="p-5">
            <ResetPasswordForm userId={user.id} />
          </div>
        </Card>
      </div>
    </>
  );
}
