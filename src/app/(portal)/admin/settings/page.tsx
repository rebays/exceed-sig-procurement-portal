import type { Metadata } from "next";
import { requirePagePermission } from "@/server/auth/session";
import { settingsService } from "@/server/services/settings.service";
import { Card, PageHeader } from "@/components/ui";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requirePagePermission("settings:manage");
  const settings = await settingsService.get();
  return (
    <>
      <PageHeader title="Portal settings" description="Changes apply to new quotes only; existing quotes keep the values they were generated with." />
      <Card className="max-w-2xl p-5">
        <SettingsForm
          gstPercent={settings.gstBps / 100}
          quoteValidityDays={settings.quoteValidityDays}
          allowedEmailDomains={settings.allowedEmailDomains.join(", ")}
        />
      </Card>
    </>
  );
}
