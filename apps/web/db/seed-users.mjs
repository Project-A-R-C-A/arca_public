// Creates one active account per demo role. Usage: pnpm db:seed-users
// Needs DATABASE_URL and SEED_USERS_PASSWORD (in apps/web/.env.local or the environment).
// Idempotent: existing emails are left untouched.
import bcrypt from "bcryptjs";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
const password = process.env.SEED_USERS_PASSWORD;
if (!url || !password) {
  console.error("Falta DATABASE_URL o SEED_USERS_PASSWORD (en apps/web/.env.local o en el entorno).");
  process.exit(1);
}

// Fictitious demo accounts, one per role in the contract.
const ACCOUNTS = [
  { email: "fiscalizador@arca.demo", name: "Órgano fiscalizador", role: "Admin", slug: null },
  { email: "autoridad@arca.demo", name: "Autoridad Presupuestaria", role: "Authority", slug: "autoridad" },
  { email: "cooperacion@arca.demo", name: "Fondo de Cooperación Verde", role: "Authority", slug: "cooperacion" },
  { email: "muni@arca.demo", name: "Municipalidad de Santa Aurora", role: "Institution", slug: "muni" },
  { email: "ong@arca.demo", name: "Fundación Raíces Verdes", role: "Institution", slug: "ong" },
  { email: "proveedor@arca.demo", name: "Proveedor de la demo", role: "Supplier", slug: null },
];

const sql = postgres(url, { max: 1, onnotice: () => {} });
try {
  const hash = await bcrypt.hash(password, 12);
  for (const a of ACCOUNTS) {
    const rows = await sql`
      insert into users (email, name, password_hash, role, slug, status)
      values (${a.email}, ${a.name}, ${hash}, ${a.role}, ${a.slug}, 'active')
      on conflict (email) do nothing
      returning email`;
    console.log(`${rows.length ? "creada " : "ya existe"}  ${a.email}  (${a.role}${a.slug ? ` ${a.slug}` : ""})`);
  }
} finally {
  await sql.end();
}
