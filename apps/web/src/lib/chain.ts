// Acceso al contrato Aerarium en Stellar Testnet. Solo se importa desde el servidor.
import {
  Account,
  Address,
  BASE_FEE,
  Contract,
  Keypair,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  scValToNative,
  xdr,
} from "@stellar/stellar-sdk";
import { cacheLife, cacheTag } from "next/cache";

import deployment from "./deployment.json";
import { CONTRACT_ERRORS } from "./format";
import type { Actor, Budget, ChainEvent, ChainState, Expense, Line } from "./types";

export const dep = deployment;
const UNIT = 10_000_000; // el activo CRC usa 7 decimales
const server = new rpc.Server(dep.rpcUrl);
const aerarium = new Contract(dep.contractId);
const token = new Contract(dep.token.contractId);

// ───────────── Codificación de argumentos ─────────────

export const sv = {
  address: (a: string) => new Address(a).toScVal(),
  u64: (n: number | bigint) => nativeToScVal(BigInt(n), { type: "u64" }),
  u32: (n: number) => nativeToScVal(n, { type: "u32" }),
  str: (s: string) => nativeToScVal(s, { type: "string" }),
  bool: (b: boolean) => nativeToScVal(b, { type: "bool" }),
  colones: (c: number) => nativeToScVal(BigInt(Math.round(c)) * BigInt(UNIT), { type: "i128" }),
  bytes32: (hex: string) => xdr.ScVal.scvBytes(Buffer.from(hex, "hex")),
};

// ───────────── Lectura (simulación, sin firmar) ─────────────

async function read(contract: Contract, method: string, ...args: xdr.ScVal[]): Promise<unknown> {
  const tx = new TransactionBuilder(new Account(dep.actors.contraloria, "0"), {
    fee: BASE_FEE,
    networkPassphrase: dep.networkPassphrase,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(30)
    .build();
  const sim = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim)) throw new Error(sim.error);
  return sim.result ? scValToNative(sim.result.retval) : undefined;
}

type Raw = Record<string, unknown>;
const variant = (v: unknown) => (Array.isArray(v) ? String(v[0]) : String(v));
const colones = (v: unknown) => Number(v) / UNIT;

function toLine(r: Raw): Line {
  const allocated = colones(r.allocated);
  const committed = colones(r.committed);
  const spent = colones(r.spent);
  return { code: String(r.code), allocated, committed, spent, available: allocated - committed - spent };
}

async function readBudget(id: number): Promise<Budget | null> {
  const r = (await read(aerarium, "get_budget", sv.u64(id))) as Raw | undefined;
  if (!r) return null;
  const codes = (r.line_codes as string[]) ?? [];
  const lines = await Promise.all(
    codes.map(async (c) => toLine((await read(aerarium, "get_line", sv.u64(id), sv.str(c))) as Raw)),
  );
  return {
    id,
    name: String(r.name),
    institution: String(r.institution),
    createdBy: String(r.created_by),
    fiscalYear: Number(r.fiscal_year),
    total: colones(r.total),
    expiresAt: Number(r.expires_at) * 1000,
    status: variant(r.status) as Budget["status"],
    lines,
  };
}

async function readExpense(id: number): Promise<Expense | null> {
  const r = (await read(aerarium, "get_expense", sv.u64(id))) as Raw | undefined;
  if (!r) return null;
  return {
    id,
    budgetId: Number(r.budget_id),
    lineCode: String(r.line_code),
    supplier: String(r.supplier),
    amount: colones(r.amount),
    invoiceHash: Buffer.from(r.invoice_hash as Uint8Array).toString("hex"),
    description: String(r.description),
    status: variant(r.status) as Expense["status"],
    riskScore: Number(r.risk_score),
    note: String(r.note),
    requestedAt: Number(r.requested_at) * 1000,
    updatedAt: Number(r.updated_at) * 1000,
  };
}

async function readActor(address: string): Promise<Actor | null> {
  const r = (await read(aerarium, "get_actor", sv.address(address))) as Raw | undefined;
  if (!r) return null;
  return {
    address,
    role: variant(r.role) as Actor["role"],
    name: String(r.name),
    legalId: String(r.legal_id),
    active: Boolean(r.active),
  };
}

async function balance(address: string): Promise<number> {
  try {
    return colones(await read(token, "balance", sv.address(address)));
  } catch {
    return 0;
  }
}

function plain(v: unknown): string | number | boolean {
  if (typeof v === "bigint") return Number(v);
  if (typeof v === "number" || typeof v === "boolean" || typeof v === "string") return v;
  if (v instanceof Uint8Array) return Buffer.from(v).toString("hex");
  if (Array.isArray(v)) return v.map(String).join(", ");
  return String(v);
}

/** Eventos del contrato, en orden. El RPC público guarda unos 7 días. */
async function readEvents(): Promise<ChainEvent[]> {
  const filters: rpc.Api.EventFilter[] = [{ type: "contract", contractIds: [dep.contractId] }];
  const out: ChainEvent[] = [];
  try {
    let res = await server.getEvents({ filters, startLedger: dep.startLedger, limit: 200 });
    for (let page = 0; page < 10; page++) {
      for (const e of res.events) {
        const topics = e.topic.map((t) => scValToNative(t));
        const value = scValToNative(e.value) as Raw;
        const data: ChainEvent["data"] = {};
        if (value && typeof value === "object" && !Array.isArray(value)) {
          for (const [k, v] of Object.entries(value)) data[k] = plain(v);
        }
        // Algunos eventos llevan una dirección como segundo topic (institución o proveedor).
        if (topics[2] !== undefined) data.party = plain(topics[2]);
        out.push({
          id: e.id,
          kind: String(topics[0]),
          ledger: e.ledger,
          closedAt: e.ledgerClosedAt,
          txHash: e.txHash,
          ref: topics[1] === undefined ? "" : String(plain(topics[1])),
          data,
        });
      }
      if (res.events.length < 200) break;
      res = await server.getEvents({ filters, cursor: res.cursor, limit: 200 });
    }
  } catch (err) {
    console.error("No se pudieron leer los eventos:", err);
  }
  return out;
}

const ADMIN_ACTOR: Actor = {
  address: dep.actors.contraloria,
  role: "Admin",
  name: "Órgano fiscalizador (demo)",
  legalId: "",
  active: true,
};

/** Todo el estado que usa la web. Cacheado unos segundos; las acciones lo invalidan. */
export async function getChainState(): Promise<ChainState> {
  "use cache";
  cacheTag("chain");
  cacheLife({ stale: 5, revalidate: 10, expire: 120 });

  const [counts, events, treasury] = await Promise.all([
    read(aerarium, "counts") as Promise<[bigint, bigint]>,
    readEvents(),
    balance(dep.contractId),
  ]);
  const [nb, ne] = counts.map(Number);
  const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

  const addresses = [
    dep.actors.autoridad,
    dep.actors.cooperacion,
    dep.actors.muni,
    dep.actors.ong,
    ...dep.actors.proveedores,
  ];
  const [budgets, expenses, actorList, supplierBalances] = await Promise.all([
    Promise.all(range(nb).map(readBudget)),
    Promise.all(range(ne).map(readExpense)),
    Promise.all(addresses.map(readActor)),
    Promise.all(dep.actors.proveedores.map(balance)),
  ]);

  const actors: Record<string, Actor> = { [ADMIN_ACTOR.address]: ADMIN_ACTOR };
  for (const a of actorList) if (a) actors[a.address] = a;

  return {
    contractId: dep.contractId,
    actors,
    budgets: budgets.filter((b): b is Budget => b !== null),
    expenses: expenses.filter((e): e is Expense => e !== null),
    events,
    treasury,
    balances: Object.fromEntries(dep.actors.proveedores.map((a, i) => [a, supplierBalances[i]])),
  };
}

// ───────────── Escritura (firma con cuentas demo de Testnet) ─────────────

/** Instituciones ejecutoras de la demo. */
export const EXECUTORS = {
  muni: { address: dep.actors.muni, secretEnv: "MUNI_SECRET" },
  ong: { address: dep.actors.ong, secretEnv: "ONG_SECRET" },
} as const;
export type ExecutorSlug = keyof typeof EXECUTORS;

export function isExecutor(slug: string): slug is ExecutorSlug {
  return slug in EXECUTORS;
}

function signer(envName: string): Keypair {
  const secret = process.env[envName];
  if (!secret) throw new Error(`Falta la variable ${envName}. Corré scripts/deploy-testnet.sh.`);
  return Keypair.fromSecret(secret);
}

export const signers = {
  fiscalizador: () => signer("CONTRALORIA_SECRET"),
  executor: (slug: ExecutorSlug) => signer(EXECUTORS[slug].secretEnv),
};

export class ContractError extends Error {}

function explain(err: unknown): string {
  const text = err instanceof Error ? err.message : String(err);
  const code = text.match(/Error\(Contract, #(\d+)\)/);
  if (code) return CONTRACT_ERRORS[Number(code[1])] ?? `Error del contrato #${code[1]}`;
  return text.length > 300 ? `${text.slice(0, 300)}…` : text;
}

/** Firma, envía y espera la confirmación. Devuelve el hash y el valor de retorno. */
export async function invoke(kp: Keypair, method: string, args: xdr.ScVal[]) {
  try {
    const source = await server.getAccount(kp.publicKey());
    const built = new TransactionBuilder(source, { fee: BASE_FEE, networkPassphrase: dep.networkPassphrase })
      .addOperation(aerarium.call(method, ...args))
      .setTimeout(60)
      .build();
    const tx = await server.prepareTransaction(built);
    tx.sign(kp);
    const sent = await server.sendTransaction(tx);
    if (sent.status === "ERROR") throw new Error(`La red rechazó la transacción (${sent.status})`);
    const res = await server.pollTransaction(sent.hash, { attempts: 30 });
    if (res.status !== rpc.Api.GetTransactionStatus.SUCCESS) {
      throw new Error(`La transacción terminó con estado ${res.status}`);
    }
    return { hash: sent.hash, value: res.returnValue ? scValToNative(res.returnValue) : null };
  } catch (err) {
    throw new ContractError(explain(err));
  }
}
