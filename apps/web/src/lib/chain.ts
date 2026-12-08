// Acceso al contrato de Arca en Stellar Testnet. Solo se importa desde el servidor.
import {
  Account,
  Address,
  Asset,
  BASE_FEE,
  Contract,
  Keypair,
  Operation,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  scValToNative,
  xdr,
} from "@stellar/stellar-sdk";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";

import { getDb } from "./db";
import deployment from "./deployment.json";
import { fetchEvents } from "./events";
import { CONTRACT_ERRORS } from "./format";
import { eventsFromDb, syncEvents } from "./indexer";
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
  /** Enum sin datos de Soroban (`Role::Supplier`): un vec con el nombre como símbolo. */
  role: (r: "Authority" | "Institution" | "Supplier") => xdr.ScVal.scvVec([xdr.ScVal.scvSymbol(r)]),
  /** `Vec<(String, i128)>`: cada tupla es un vec de dos elementos. */
  lines: (lines: { code: string; amount: number }[]): xdr.ScVal =>
    xdr.ScVal.scvVec(lines.map((l) => xdr.ScVal.scvVec([sv.str(l.code), sv.colones(l.amount)]))),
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

/** Clave de almacenamiento `DataKey::Nombre(args…)` del contrato: un vec con el nombre como símbolo. */
const dataKey = (name: string, ...args: xdr.ScVal[]) => xdr.ScVal.scvVec([xdr.ScVal.scvSymbol(name), ...args]);

/**
 * Lee varias entradas persistentes del contrato con getLedgerEntries: una llamada
 * por cada 200 claves, en vez de una simulación por dato. Devuelve undefined
 * donde la entrada no existe (lo mismo que el getter devolvería como None).
 */
async function readEntries(keys: xdr.ScVal[]): Promise<(Raw | undefined)[]> {
  const ledgerKeys = keys.map((key) =>
    xdr.LedgerKey.contractData(
      new xdr.LedgerKeyContractData({
        contract: aerarium.address().toScAddress(),
        key,
        durability: xdr.ContractDataDurability.persistent,
      }),
    ),
  );
  const chunks: xdr.LedgerKey[][] = [];
  for (let i = 0; i < ledgerKeys.length; i += 200) chunks.push(ledgerKeys.slice(i, i + 200));
  const found = new Map<string, Raw>();
  for (const { entries } of await Promise.all(chunks.map((c) => server.getLedgerEntries(...c)))) {
    for (const e of entries) {
      if (e.val.type === "contractData") found.set(e.key.toXDR("base64"), scValToNative(e.val.contractData.val) as Raw);
    }
  }
  return ledgerKeys.map((k) => found.get(k.toXDR("base64")));
}

function toBudget(id: number, r: Raw, lines: Line[]): Budget {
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

function toExpense(id: number, r: Raw): Expense {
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
    retained: colones(r.retained ?? 0),
    deliveryHash: r.delivery_hash ? Buffer.from(r.delivery_hash as Uint8Array).toString("hex") : null,
    requestedAt: Number(r.requested_at) * 1000,
    updatedAt: Number(r.updated_at) * 1000,
  };
}

/**
 * Busca un documento (factura o acta) por su SHA-256 directamente en el
 * contrato: devuelve el id del gasto que lo usó, o null. No depende de la base
 * de datos ni de la web: es la misma consulta que cualquiera puede hacer.
 */
export async function findDocument(hashHex: string): Promise<number | null> {
  const id = await read(aerarium, "invoice_used", sv.bytes32(hashHex));
  return id === undefined || id === null ? null : Number(id);
}

function toActor(address: string, r: Raw): Actor {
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

/**
 * Eventos del contrato, en orden. Con base de datos: sincroniza lo nuevo y lee
 * el historial completo de Postgres. Sin base (o si falla): lee del RPC, que
 * guarda unos 7 días.
 */
async function readEvents(): Promise<{ events: ChainEvent[]; source: "db" | "rpc" }> {
  if (getDb()) {
    try {
      await syncEvents();
      return { events: await eventsFromDb(), source: "db" };
    } catch (err) {
      console.error("Indexador no disponible, leo del RPC:", err);
    }
  }
  try {
    return { events: (await fetchEvents()).events, source: "rpc" };
  } catch (err) {
    console.error("No se pudieron leer los eventos:", err);
    return { events: [], source: "rpc" };
  }
}

const ADMIN_ACTOR: Actor = {
  address: dep.actors.contraloria,
  role: "Admin",
  name: "Órgano fiscalizador (demo)",
  legalId: "",
  active: true,
};

/**
 * Para páginas: el estado de la cadena siempre se resuelve al pedir la página,
 * nunca en el build (el caché dura menos de 5 minutos). `connection()` lo deja
 * explícito y evita que Next intente prerenderizarlo.
 */
export async function liveChainState(): Promise<ChainState> {
  await connection();
  return getChainState();
}

/** Todo el estado que usa la web. Cacheado unos segundos; las acciones lo invalidan. */
export async function getChainState(): Promise<ChainState> {
  "use cache";
  cacheTag("chain");
  // Se refresca en segundo plano cada 10 s; con `expire` largo nadie espera una lectura bloqueante.
  cacheLife({ stale: 5, revalidate: 10, expire: 86_400 });

  const [counts, { events, source }, treasury] = await Promise.all([
    read(aerarium, "counts") as Promise<[bigint, bigint]>,
    readEvents(),
    balance(dep.contractId),
  ]);
  const [nb, ne] = counts.map(Number);
  const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

  // Actores: los del despliegue más los que se registraron después (eventos).
  const addresses = [
    ...new Set([
      dep.actors.autoridad,
      dep.actors.cooperacion,
      dep.actors.muni,
      dep.actors.ong,
      ...dep.actors.proveedores,
      ...events.filter((e) => e.kind === "actor_registered").map((e) => e.ref),
    ]),
  ];
  // Presupuestos, gastos y actores en una sola lectura del ledger.
  const raw = await readEntries([
    ...range(nb).map((id) => dataKey("Budget", sv.u64(id))),
    ...range(ne).map((id) => dataKey("Expense", sv.u64(id))),
    ...addresses.map((a) => dataKey("Actor", sv.address(a))),
  ]);
  const budgetRaw = raw.slice(0, nb);
  const expenseRaw = raw.slice(nb, nb + ne);
  const actorRaw = raw.slice(nb + ne);

  const actors: Record<string, Actor> = { [ADMIN_ACTOR.address]: ADMIN_ACTOR };
  addresses.forEach((a, i) => {
    if (actorRaw[i]) actors[a] = toActor(a, actorRaw[i]);
  });
  const suppliers = Object.values(actors).filter((a) => a.role === "Supplier").map((a) => a.address);

  // Las partidas de cada presupuesto (otra lectura) y los saldos de los proveedores, a la vez.
  const lineRefs = budgetRaw.flatMap((r, i) => (r ? ((r.line_codes as string[]) ?? []).map((code) => ({ id: i + 1, code })) : []));
  const [lineRaw, supplierBalances] = await Promise.all([
    readEntries(lineRefs.map((l) => dataKey("Line", sv.u64(l.id), sv.str(l.code)))),
    Promise.all(suppliers.map(balance)),
  ]);
  const linesOf = (id: number) =>
    lineRefs.flatMap((l, i) => (l.id === id && lineRaw[i] ? [toLine(lineRaw[i])] : []));

  return {
    contractId: dep.contractId,
    actors,
    budgets: budgetRaw.flatMap((r, i) => (r ? [toBudget(i + 1, r, linesOf(i + 1))] : [])),
    expenses: expenseRaw.flatMap((r, i) => (r ? [toExpense(i + 1, r)] : [])),
    events,
    eventSource: source,
    treasury,
    balances: Object.fromEntries(suppliers.map((a, i) => [a, supplierBalances[i]])),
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
  return Object.hasOwn(EXECUTORS, slug);
}

function signer(envName: string): Keypair {
  const secret = process.env[envName];
  if (!secret) throw new Error(`Falta la variable ${envName}. Hay que correr scripts/deploy-testnet.sh.`);
  return Keypair.fromSecret(secret);
}

/** Financiadores de la demo: quienes crean presupuestos (rol Authority). */
export const FUNDERS = {
  autoridad: { address: dep.actors.autoridad, secretEnv: "AUTORIDAD_SECRET" },
  cooperacion: { address: dep.actors.cooperacion, secretEnv: "COOPERACION_SECRET" },
} as const;
export type FunderSlug = keyof typeof FUNDERS;

export function isFunder(slug: string): slug is FunderSlug {
  return Object.hasOwn(FUNDERS, slug);
}

export const signers = {
  fiscalizador: () => signer("CONTRALORIA_SECRET"),
  executor: (slug: ExecutorSlug) => signer(EXECUTORS[slug].secretEnv),
  funder: (slug: FunderSlug) => signer(FUNDERS[slug].secretEnv),
  emisor: () => signer("EMISOR_SECRET"),
};

export class ContractError extends Error {}

function explain(err: unknown): string {
  const text = err instanceof Error ? err.message : String(err);
  const code = text.match(/Error\(Contract, #(\d+)\)/);
  if (code) return CONTRACT_ERRORS[Number(code[1])] ?? `Error del contrato #${code[1]}`;
  return text.length > 300 ? `${text.slice(0, 300)}…` : text;
}

// Cada cuenta de Stellar tiene un número de secuencia: dos transacciones firmadas a la vez por la misma cuenta
// chocan y la red rechaza una. En la demo pública varias personas pagan con la misma municipalidad, así que
// encolamos los envíos por cuenta dentro del proceso y, si igual choca (otra instancia del servidor), reintentamos.
const queues = new Map<string, Promise<unknown>>();

function inQueue<T>(account: string, task: () => Promise<T>): Promise<T> {
  const prev = queues.get(account) ?? Promise.resolve();
  const next = prev.catch(() => undefined).then(task);
  queues.set(account, next);
  void next.finally(() => {
    if (queues.get(account) === next) queues.delete(account);
  }).catch(() => undefined);
  return next;
}

const RETRYABLE = new Set(["txBadSeq", "txTooLate", "txInsufficientFee"]);

async function signAndSend(kp: Keypair, method: string, args: xdr.ScVal[], contract: Contract) {
  for (let attempt = 1; ; attempt++) {
    const source = await server.getAccount(kp.publicKey());
    const built = new TransactionBuilder(source, { fee: BASE_FEE, networkPassphrase: dep.networkPassphrase })
      .addOperation(contract.call(method, ...args))
      .setTimeout(60)
      .build();
    const tx = await server.prepareTransaction(built);
    tx.sign(kp);
    const sent = await server.sendTransaction(tx);
    const code = sent.status === "ERROR" ? sent.errorResult?.result.type : undefined;
    const retry = sent.status === "TRY_AGAIN_LATER" || (code !== undefined && RETRYABLE.has(code));
    if (retry && attempt < 5) {
      await new Promise((r) => setTimeout(r, 400 * attempt + Math.random() * 400));
      continue;
    }
    if (sent.status === "ERROR" || sent.status === "TRY_AGAIN_LATER") {
      throw new Error(`La red rechazó la transacción (${code ?? sent.status})`);
    }
    const res = await server.pollTransaction(sent.hash, { attempts: 30 });
    if (res.status !== rpc.Api.GetTransactionStatus.SUCCESS) {
      throw new Error(`La transacción terminó con estado ${res.status}`);
    }
    return { hash: sent.hash, value: res.returnValue ? scValToNative(res.returnValue) : null };
  }
}

/** Firma, envía y espera la confirmación. Devuelve el hash y el valor de retorno. */
export async function invoke(kp: Keypair, method: string, args: xdr.ScVal[], contract: Contract = aerarium) {
  try {
    return await inQueue(kp.publicKey(), () => signAndSend(kp, method, args, contract));
  } catch (err) {
    throw new ContractError(explain(err));
  }
}

/**
 * Simula el depósito del financiador: el emisor del CRC de prueba acuña
 * colones en la tesorería del contrato. En producción sería un depósito real
 * por medio de un anchor.
 */
export async function depositToTreasury(amount: number) {
  return invoke(signers.emisor(), "mint", [sv.address(dep.contractId), sv.colones(amount)], token);
}

/**
 * Crea una cuenta de Testnet para un proveedor nuevo: la fondea con Friendbot
 * y le abre la trustline del CRC para que pueda recibir pagos. La llave
 * secreta se descarta: el proveedor solo recibe, no firma nada en la demo.
 */
export async function createSupplierAccount(): Promise<string> {
  const kp = Keypair.random();
  const fund = await fetch(`https://friendbot.stellar.org?addr=${kp.publicKey()}`);
  if (!fund.ok) throw new ContractError("Friendbot no pudo fondear la cuenta de prueba. Intente de nuevo.");
  try {
    const source = await server.getAccount(kp.publicKey());
    const tx = new TransactionBuilder(source, { fee: BASE_FEE, networkPassphrase: dep.networkPassphrase })
      .addOperation(Operation.changeTrust({ asset: new Asset(dep.token.code, dep.token.issuer) }))
      .setTimeout(60)
      .build();
    tx.sign(kp);
    const sent = await server.sendTransaction(tx);
    if (sent.status === "ERROR") throw new Error("La red rechazó la trustline");
    const res = await server.pollTransaction(sent.hash, { attempts: 30 });
    if (res.status !== rpc.Api.GetTransactionStatus.SUCCESS) throw new Error(`Trustline: ${res.status}`);
  } catch (err) {
    throw new ContractError(explain(err));
  }
  return kp.publicKey();
}
