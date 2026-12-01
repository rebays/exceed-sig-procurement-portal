import NextAuth from "next-auth";
import { authConfig } from "@/server/auth/auth.config";

/**
 * Network-edge gate: redirects anonymous visitors to /login. This is a
 * convenience layer only — every page, action and route handler re-checks the
 * session and role on the server.
 */
const { auth } = NextAuth(authConfig);

export default auth;

export const config = {
  // Everything except Auth.js endpoints, the secret-protected cron endpoint, Next internals and static assets.
  matcher: ["/((?!api/auth|api/cron|_next/static|_next/image|favicon.ico|images/|.*\\.(?:png|jpg|jpeg|svg|webp|ico|csv)$).*)"],
};
