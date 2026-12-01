import type { Metadata } from "next";
import Link from "next/link";
import { requirePagePermission } from "@/server/auth/session";
import { settingsService } from "@/server/services/settings.service";
import { Card, PageHeader } from "@/components/ui";
import { CreateUserForm } from "../user-forms";

export const metadata: Metadata = { title: "Add user" };

export default async function NewUserPage() {
  await requirePagePermission("user:manage");
  const { allowedEmailDomains } = await settingsService.get();
  return (
    <>
      <PageHeader
        eyebrow={
          <Link href="/admin/users" className="hover:underline">
            ← Users
          </Link>
        }
        title="Add user"
        description="Create an account for an authorised ICT officer, approving officer or Exceed administrator."
      />
      <Card className="p-5">
        <CreateUserForm domains={allowedEmailDomains} />
      </Card>
    </>
  );
}
