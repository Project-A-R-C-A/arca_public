// Indexador: copia los eventos del contrato a Postgres para no perderlos
// cuando el RPC público los borra (unos 7 días). Lo llaman getChainState()
// en cada recarga del caché y /api/indexer (para un cron).
import { getDb } from "./db";
import deployment from "./deployment.json";
import { fetchEvents } from "./events";
import type { ChainEvent } from "./types";

const CONTRACT = deployment.contractId;

/** Trae lo nuevo desde el último cursor y lo guarda. Devuelve cuántos eventos insertó. */
export async function syncEvents(): Promise<{ inserted: number; latestLedger: number }> {
  const sql = getDb();
  if (!sql) throw new Error("Sin DATABASE_URL no hay base para indexar.");

  const [state] = await sql<{ cursor: string | null }[]>`
    select cursor from indexer_state where contract_id = ${CONTRACT}`;
  const { events, cursor, latestLedger } = await fetchEvents(state?.cursor);

  let inserted = 0;
  if (events.length) {
    const rows = events.map((e) => ({
      id: e.id,
      contract_id: CONTRACT,
      ledger: e.ledger,
      closed_at: e.closedAt,
      tx_hash: e.txHash,
      kind: e.kind,
      ref: e.ref,
      party: typeof e.data.party === "string" ? e.data.party : null,
      data: JSON.stringify(e.data),
    }));
    const result = await sql`
      insert into chain_events (id, contract_id, ledger, closed_at, tx_hash, kind, ref, party, data)
      select id, contract_id, ledger, closed_at::timestamptz, tx_hash, kind, ref, party, data::jsonb
      from jsonb_to_recordset(${JSON.stringify(rows)}::text::jsonb) as x(
        id text, contract_id text, ledger int, closed_at text, tx_hash text,
        kind text, ref text, party text, data text)
      on conflict (id) do nothing`;
    inserted = result.count;
  }

  await sql`
    insert into indexer_state (contract_id, cursor, last_ledger, updated_at)
    values (${CONTRACT}, ${cursor ?? null}, ${latestLedger}, now())
    on conflict (contract_id) do update
      set cursor = excluded.cursor, last_ledger = excluded.last_ledger, updated_at = now()`;

  return { inserted, latestLedger };
}

/** Todos los eventos indexados del contrato actual, en orden. */
export async function eventsFromDb(): Promise<ChainEvent[]> {
  const sql = getDb();
  if (!sql) return [];
  const rows = await sql<
    { id: string; kind: string; ledger: number; closed_at: Date; tx_hash: string; ref: string; data: ChainEvent["data"] }[]
  >`
    select id, kind, ledger, closed_at, tx_hash, ref, data
    from chain_events where contract_id = ${CONTRACT}
    order by ledger, id`;
  return rows.map((r) => ({
    id: r.id,
    kind: r.kind,
    ledger: r.ledger,
    closedAt: new Date(r.closed_at).toISOString(),
    txHash: r.tx_hash,
    ref: r.ref,
    data: r.data,
  }));
}
