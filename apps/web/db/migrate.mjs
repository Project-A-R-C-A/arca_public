// Aplica db/schema.sql a DATABASE_URL. Uso: pnpm db:migrate
import { readFile } from "node:fs/promises";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Falta DATABASE_URL (en apps/web/.env.local o en el entorno).");
  process.exit(1);
}

const sql = postgres(url, { max: 1, onnotice: () => {} });
try {
  const schema = await readFile(new URL("./schema.sql", import.meta.url), "utf8");
  await sql.unsafe(schema);
  const tables = await sql`
    select table_name, table_type from information_schema.tables
    where table_schema = 'public' order by table_type, table_name`;
  console.log("Esquema aplicado:");
  for (const t of tables) console.log(`  ${t.table_type === "VIEW" ? "vista " : "tabla "} ${t.table_name}`);
} finally {
  await sql.end();
}
