// Web accounts stored in Postgres (`users` table). Server only.
import "server-only";

import bcrypt from "bcryptjs";

import { isUserRole, normalizeEmail, type UserRole } from "@/lib/auth-rules";
import { getDb } from "@/lib/db";

const BCRYPT_COST = 12;
// Compared against when the email does not exist, so both paths take the same time.
const DUMMY_HASH = "$2b$12$65Q13rel344mgIqVC6Xf6ubvnyBYhUQX7g1osyhilWz6gKyKervfi";

export type UserStatus = "pending" | "active" | "rejected";
export type AccountUser = {
  id: string;
  email: string;
  name: string;
  role: UserRole | null;
  slug: string | null;
  status: UserStatus;
  createdAt: string;
};

/** Thrown when DATABASE_URL is missing: accounts cannot exist without the database. */
export class AuthUnavailableError extends Error {
  constructor() {
    super("Las cuentas no están disponibles: falta configurar la base de datos.");
  }
}

function db() {
  const sql = getDb();
  if (!sql) throw new AuthUnavailableError();
  return sql;
}

type Row = { id: string; email: string; name: string; role: string | null; slug: string | null; status: UserStatus; created_at: Date };

function toUser(r: Row): AccountUser {
  return {
    id: r.id,
    email: r.email,
    name: r.name,
    role: isUserRole(r.role) ? r.role : null,
    slug: r.slug,
    status: r.status,
    createdAt: r.created_at.toISOString(),
  };
}

/** New accounts start pending, with no role. Returns null if the email is taken. */
export async function createUser(input: { name: string; email: string; password: string }): Promise<AccountUser | null> {
  const hash = await bcrypt.hash(input.password, BCRYPT_COST);
  const rows = await db()<Row[]>`
    insert into users (email, name, password_hash)
    values (${normalizeEmail(input.email)}, ${input.name.trim()}, ${hash})
    on conflict (email) do nothing
    returning id, email, name, role, slug, status, created_at`;
  return rows[0] ? toUser(rows[0]) : null;
}

export type CredentialsResult = { ok: true; user: AccountUser } | { ok: false; reason: "invalid" | "pending" | "rejected" };

export async function verifyCredentials(email: string, password: string): Promise<CredentialsResult> {
  const rows = await db()<(Row & { password_hash: string })[]>`
    select id, email, name, role, slug, status, created_at, password_hash
    from users where email = ${normalizeEmail(email)}`;
  const row = rows[0];
  const match = await bcrypt.compare(password, row?.password_hash ?? DUMMY_HASH);
  if (!row || !match) return { ok: false, reason: "invalid" };
  // Only reveal the account state to someone who knows the password.
  if (row.status === "pending") return { ok: false, reason: "pending" };
  if (row.status === "rejected" || !isUserRole(row.role)) return { ok: false, reason: "rejected" };
  return { ok: true, user: toUser(row) };
}

export async function findUser(id: string): Promise<AccountUser | null> {
  const rows = await db()<Row[]>`
    select id, email, name, role, slug, status, created_at from users where id = ${id}::uuid`;
  return rows[0] ? toUser(rows[0]) : null;
}

export async function listUsers(): Promise<AccountUser[]> {
  const rows = await db()<Row[]>`
    select id, email, name, role, slug, status, created_at from users
    order by (status = 'pending') desc, created_at desc`;
  return rows.map(toUser);
}

/** Activates an account with a role (and slug when the role needs one). */
export async function grantAccess(id: string, role: UserRole, slug: string | null): Promise<boolean> {
  const rows = await db()`
    update users set role = ${role}, slug = ${slug}, status = 'active', updated_at = now()
    where id = ${id}::uuid returning id`;
  return rows.length === 1;
}

export async function rejectUser(id: string): Promise<boolean> {
  const rows = await db()`
    update users set status = 'rejected', updated_at = now()
    where id = ${id}::uuid returning id`;
  return rows.length === 1;
}

export async function findUserByEmail(email: string): Promise<AccountUser | null> {
  const rows = await db()<Row[]>`
    select id, email, name, role, slug, status, created_at from users where email = ${normalizeEmail(email)}`;
  return rows[0] ? toUser(rows[0]) : null;
}
