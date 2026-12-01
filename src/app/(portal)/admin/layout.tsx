import { requirePagePermission } from "@/server/auth/session";

/** Admin pages share the portal sidebar (Administration group); this layout only guards access. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requirePagePermission("catalogue:manage");
  return children;
}
