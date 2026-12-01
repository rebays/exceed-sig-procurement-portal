import type { Metadata } from "next";
import { LoginForm } from "./login-form";
import { redirect } from "next/navigation";
import { param } from "@/lib/utils";
import { getActor } from "@/server/auth/session";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  // Already signed in with an active account → straight to the portal.
  if (await getActor()) redirect("/");
  const sp = await searchParams;
  const raw = param(sp.callbackUrl);
  // Auth.js passes an absolute URL; keep only the path so we never redirect off-site.
  let callbackUrl = "/";
  if (raw) {
    try {
      const u = new URL(raw, "http://localhost");
      callbackUrl = `${u.pathname}${u.search}`;
    } catch {
      callbackUrl = "/";
    }
  }
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
      <p className="mt-1 text-sm text-muted">Use the account issued to you by the portal administrator.</p>
      <LoginForm callbackUrl={callbackUrl} />
      <p className="mt-8 text-xs text-muted">
        This system is restricted to authorised personnel of the Solomon Islands Government ICT Services Department
        and Exceed Enterprise Limited. All activity is logged.
      </p>
    </>
  );
}
