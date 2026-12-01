import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { authConfig } from "./auth.config";
import { loginSchema } from "@/domain/schemas";
import { authService } from "@/server/services/auth.service";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const parsed = loginSchema.safeParse(raw);
        if (!parsed.success) return null;
        const result = await authService.authenticate(parsed.data.email, parsed.data.password);
        if (result.status !== "ok") return null;
        return { id: result.user.id, name: result.user.name, email: result.user.email };
      },
    }),
  ],
});
