// Auth.js config, ported from Sego's sego_frontend (Credentials + JWT session).
// Difference: there is no auth backend; accounts are checked against Postgres.
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { accessFor, homeFor, isUserRole, normalizeEmail, type SessionUser } from "@/lib/auth-rules";
import { findUser, verifyCredentials } from "@/lib/users";

/** Re-read the role from the database this often, so approvals and revocations apply. */
const REVALIDATE_INTERVAL_MS = 5 * 60 * 1000;

/** Login failure with a code the login page can explain. The code ends up in the URL: keep it generic. */
export class AccountStateError extends CredentialsSignin {
  constructor(code: "pending" | "rejected") {
    super();
    this.code = code;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET,
  trustHost: true,
  session: { strategy: "jwt", maxAge: 4 * 60 * 60 },
  pages: { signIn: "/login" },
  callbacks: {
    async signIn({ account }) {
      return account?.provider === "credentials";
    },
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.slug = user.slug;
        token.checkedAt = Date.now();
        return token;
      }
      const checkedAt = typeof token.checkedAt === "number" ? token.checkedAt : 0;
      const stale = Date.now() - checkedAt >= REVALIDATE_INTERVAL_MS;
      if (!stale || !token.sub) return token;
      try {
        const fresh = await findUser(token.sub);
        // Deleted, rejected or demoted to pending: the session ends.
        if (!fresh || fresh.status !== "active" || !fresh.role) return null;
        token.role = fresh.role;
        token.slug = fresh.slug;
        token.name = fresh.name;
        token.checkedAt = Date.now();
      } catch (err) {
        // Database down: fail closed when a stale token cannot be revalidated.
        console.error("No se pudo revalidar la sesión", err);
        return null;
      }
      return token;
    },
    async session({ session, token }) {
      session.user.id = token.sub ?? "";
      session.user.role = isUserRole(token.role) ? token.role : null;
      session.user.slug = typeof token.slug === "string" ? token.slug : null;
      return session;
    },
  },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Correo", type: "email" },
        password: { label: "Contraseña", type: "password" },
      },
      authorize: async (credentials) => {
        const email = typeof credentials?.email === "string" ? normalizeEmail(credentials.email) : "";
        const password = typeof credentials?.password === "string" ? credentials.password : "";
        if (!email || !password) return null;

        const result = await verifyCredentials(email, password);
        if (!result.ok) {
          if (result.reason === "invalid") return null;
          throw new AccountStateError(result.reason);
        }
        const { id, name, role, slug } = result.user;
        return { id, name, email: result.user.email, role, slug };
      },
    }),
  ],
});

/** The signed-in user's role and slug, or null. For server actions and pages. */
export async function currentUser(): Promise<(SessionUser & { id: string; name: string }) | null> {
  // Auth.js uses randomness before it reads the cookie: mark the render as request-time first.
  await connection();
  const session = await auth();
  if (!session?.user?.id) return null;
  return { id: session.user.id, name: session.user.name ?? "", role: session.user.role, slug: session.user.slug };
}

/**
 * Re-reads the signed-in user directly from Postgres so revocations and role
 * changes take effect immediately on state-changing server actions. Fails closed
 * if the database is unavailable.
 */
export async function verifiedCurrentUser(): Promise<(SessionUser & { id: string; name: string }) | null> {
  const user = await currentUser();
  if (!user) return null;
  try {
    const fresh = await findUser(user.id);
    if (!fresh || fresh.status !== "active" || !fresh.role) return null;
    return { id: fresh.id, name: fresh.name, role: fresh.role, slug: fresh.slug };
  } catch (err) {
    console.error("No se pudo verificar la cuenta contra la base", err);
    return null;
  }
}

/** Defense-in-depth page guard for protected Server Components (in addition to proxy.ts). */
export async function requirePageAccess(path: string): Promise<void> {
  const user = await currentUser();
  const access = accessFor(path, user);
  if (access === "login") redirect(`/login?next=${encodeURIComponent(path)}`);
  if (access === "forbidden") redirect(homeFor(user));
}
