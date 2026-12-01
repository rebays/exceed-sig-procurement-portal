import type { NextAuthConfig } from "next-auth";

export const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60; // one working day

const PUBLIC_PATHS = ["/login"];

/**
 * Edge/proxy-safe Auth.js config: no database or bcrypt imports. The proxy only
 * uses it to check that a session cookie exists; real authorisation happens in
 * the server layer (requireActor + policies) on every request.
 */
export const authConfig = {
  pages: { signIn: "/login" },
  session: { strategy: "jwt", maxAge: SESSION_MAX_AGE_SECONDS },
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      const isLoggedIn = Boolean(auth?.user);
      const isPublic = PUBLIC_PATHS.some((p) => request.nextUrl.pathname.startsWith(p));
      // /login is always reachable. The login page itself sends users with a
      // *valid* account to the dashboard; redirecting here (JWT-only) would loop
      // for a deactivated user whose token hasn't expired yet.
      if (isPublic) return true;
      return isLoggedIn; // false => redirect to pages.signIn with callbackUrl
    },
    jwt({ token, user }) {
      if (user?.id) token.sub = user.id;
      return token;
    },
    session({ session, token }) {
      if (token.sub && session.user) session.user.id = token.sub;
      return session;
    },
  },
} satisfies NextAuthConfig;
