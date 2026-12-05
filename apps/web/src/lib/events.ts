// Lectura y decodificación de eventos del contrato desde el RPC de Stellar.
// La usan chain.ts (sin base de datos) y indexer.ts (con base de datos).
import { rpc, scValToNative } from "@stellar/stellar-sdk";

import deployment from "./deployment.json";
import type { ChainEvent } from "./types";

const server = new rpc.Server(deployment.rpcUrl);
const PAGE = 200;
/** El RPC público guarda unos 7 días (~120 960 ledgers). Dejamos margen. */
const RETENTION_LEDGERS = 120_000;

function plain(v: unknown): string | number | boolean {
  if (typeof v === "bigint") return Number(v);
  if (typeof v === "number" || typeof v === "boolean" || typeof v === "string") return v;
  if (v instanceof Uint8Array) return Buffer.from(v).toString("hex");
  if (Array.isArray(v)) return v.map(String).join(", ");
  return String(v);
}

function decode(e: rpc.Api.EventResponse): ChainEvent {
  const topics = e.topic.map((t) => scValToNative(t));
  const value = scValToNative(e.value) as Record<string, unknown> | undefined;
  const data: ChainEvent["data"] = {};
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const [k, v] of Object.entries(value)) data[k] = plain(v);
  }
  // Algunos eventos llevan una dirección como segundo topic (institución o proveedor).
  if (topics[2] !== undefined) data.party = plain(topics[2]);
  return {
    id: e.id,
    kind: String(topics[0]),
    ledger: e.ledger,
    closedAt: e.ledgerClosedAt,
    txHash: e.txHash,
    ref: topics[1] === undefined ? "" : String(plain(topics[1])),
    data,
  };
}

const filters: rpc.Api.EventFilter[] = [{ type: "contract", contractIds: [deployment.contractId] }];

/**
 * Trae eventos desde un cursor (o desde el ledger de despliegue si no hay).
 * Si el ledger inicial ya salió de la ventana del RPC, arranca desde lo más
 * viejo que el RPC todavía tiene.
 */
export async function fetchEvents(cursor?: string | null, maxPages = 20) {
  const events: ChainEvent[] = [];
  let res: rpc.Api.GetEventsResponse;
  try {
    res = cursor
      ? await server.getEvents({ filters, cursor, limit: PAGE })
      : await server.getEvents({ filters, startLedger: deployment.startLedger, limit: PAGE });
  } catch {
    // El cursor o el ledger inicial ya salieron de la ventana del RPC.
    const latest = await server.getLatestLedger();
    const start = Math.max(deployment.startLedger, latest.sequence - RETENTION_LEDGERS);
    res = await server.getEvents({ filters, startLedger: start, limit: PAGE });
  }
  for (let page = 0; page < maxPages; page++) {
    events.push(...res.events.map(decode));
    if (res.events.length < PAGE) break;
    res = await server.getEvents({ filters, cursor: res.cursor, limit: PAGE });
  }
  return { events, cursor: res.cursor, latestLedger: res.latestLedger };
}
