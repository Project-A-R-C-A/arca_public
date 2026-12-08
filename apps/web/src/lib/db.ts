// Conexión a Postgres. Opcional: sin DATABASE_URL la web lee todo del RPC.
import postgres from "postgres";

type Sql = ReturnType<typeof postgres>;
const g = globalThis as { __aerariumSql?: Sql };

export function getDb(): Sql | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  // Una sola conexión compartida, también entre recargas de `next dev`.
  g.__aerariumSql ??= postgres(url, { max: 5, idle_timeout: 20, connect_timeout: 5, onnotice: () => {} });
  return g.__aerariumSql;
}
