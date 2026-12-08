// Pure authentication and authorization rules. No imports: shared by the
// proxy, server actions and Auth.js config, and tested with `node --test`.

export const ROLES = ["Admin", "Authority", "Institution", "Supplier"] as const;
export type UserRole = (typeof ROLES)[number];

/** What the session knows about a user. `role` is null while the account is pending. */
export type SessionUser = { role: UserRole | string | null; slug: string | null };

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

/** Roles whose page and signer depend on a slug (which institution or funder). */
export function roleNeedsSlug(role: UserRole): boolean {
  return role === "Authority" || role === "Institution";
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Same policy as Sego: 8+ characters, upper, lower, and a digit or symbol. */
export function passwordProblem(password: string): string | null {
  if (password.length < 8) return "La contraseña necesita al menos 8 caracteres.";
  // bcrypt ignores everything after 72 bytes.
  if (new TextEncoder().encode(password).length > 72) return "La contraseña puede tener como máximo 72 caracteres.";
  if (!/[A-Z]/.test(password)) return "La contraseña necesita una mayúscula.";
  if (!/[a-z]/.test(password)) return "La contraseña necesita una minúscula.";
  if (!/[\d\W_]/.test(password)) return "La contraseña necesita un número o un símbolo.";
  return null;
}

export type SignupInput = { name: string; email: string; password: string; confirm: string };

export function signupProblem(input: SignupInput): string | null {
  const name = input.name.trim();
  if (name.length < 2 || name.length > 120) return "Escribí tu nombre completo.";
  if (!EMAIL.test(normalizeEmail(input.email))) return "El correo no es válido.";
  const weak = passwordProblem(input.password);
  if (weak) return weak;
  if (input.password !== input.confirm) return "Las contraseñas no coinciden.";
  return null;
}

/** Each protected page and the user that may open it. */
function pageOwner(path: string): ((u: SessionUser) => boolean) | null {
  const [, first, second] = path.split("/");
  switch (first) {
    case "fiscalizador":
      return (u) => u.role === "Admin";
    case "financiador":
      return (u) => u.role === "Authority" && u.slug === second;
    case "ejecutor":
      return (u) => u.role === "Institution" && u.slug === second;
    case "proveedor":
      return (u) => u.role === "Supplier";
    default:
      return null;
  }
}

/** "ok" to render, "login" to send to /login, "forbidden" for a signed-in user without rights. */
export function accessFor(path: string, user: SessionUser | null): "ok" | "login" | "forbidden" {
  const owner = pageOwner(path);
  if (!owner) return "ok";
  if (!user) return "login";
  return owner(user) ? "ok" : "forbidden";
}

/** Where a user lands after signing in. */
export function homeFor(user: SessionUser | null): string {
  switch (user?.role) {
    case "Admin":
      return "/fiscalizador";
    case "Authority":
      return user.slug ? `/financiador/${user.slug}` : "/panel";
    case "Institution":
      return user.slug ? `/ejecutor/${user.slug}` : "/panel";
    case "Supplier":
      return "/proveedor";
    default:
      return "/panel";
  }
}

/** Whether the user may make a server action sign with this key. */
export function canSignAs(user: SessionUser | null, signer: "fiscalizador" | "executor" | "funder", slug?: string): boolean {
  if (!user) return false;
  if (signer === "fiscalizador") return user.role === "Admin";
  if (signer === "executor") return user.role === "Institution" && !!slug && user.slug === slug;
  return user.role === "Authority" && !!slug && user.slug === slug;
}

/** The `next` param after login, only if it is a path on this site (no open redirect). */
export function safeNext(next: string | null | undefined): string | null {
  if (!next || /[\x00-\x1f\x7f]/.test(next) || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) {
    return null;
  }
  try {
    const parsed = new URL(next, "http://arca.invalid");
    if (parsed.origin !== "http://arca.invalid") return null;
    if (parsed.pathname === "/login" || parsed.pathname === "/signup") return null;
    return parsed.pathname + parsed.search + parsed.hash;
  } catch {
    return null;
  }
}
