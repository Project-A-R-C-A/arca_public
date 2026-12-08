// Session and JWT fields added by src/auth.ts (same approach as Sego's next-auth.d.ts).
import type { DefaultSession } from "next-auth";

import type { UserRole } from "@/lib/auth-rules";

declare module "next-auth" {
  interface User {
    role?: UserRole | null;
    slug?: string | null;
  }
  interface Session {
    user: DefaultSession["user"] & {
      id: string;
      role: UserRole | null;
      slug: string | null;
    };
  }
}

// JWT fields (role, slug, checkedAt) are read with type guards in src/auth.ts:
// augmenting "next-auth/jwt" does not reach @auth/core's JWT in this beta.
