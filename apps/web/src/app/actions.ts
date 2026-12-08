"use server";

import { updateTag } from "next/cache";

import { StrKey } from "@stellar/stellar-sdk";

import {
  ContractError,
  createSupplierAccount,
  depositToTreasury,
  findDocument,
  getChainState,
  invoke,
  isExecutor,
  isFunder,
  signers,
  sv,
} from "@/lib/chain";
import { verifiedCurrentUser } from "@/auth";
import { canSignAs } from "@/lib/auth-rules";
import { scoreExpense } from "@/lib/risk";

export type ActionState = { ok: boolean; message: string; hash?: string } | null;

/**
 * Every action that signs with a role's key checks the session first: the proxy
 * only guards pages, and server actions can be called directly.
 */
async function requireSigner(signer: "fiscalizador" | "executor" | "funder", slug?: string): Promise<ActionState> {
  const user = await verifiedCurrentUser();
  if (canSignAs(user, signer, slug)) return null;
  return { ok: false, message: user ? "Tu cuenta no tiene permiso para esta acción." : "Iniciá sesión para hacer esto." };
}

/** Deposits mint test colones: funders and the fiscalizador may do it. */
async function requireDepositor(): Promise<ActionState> {
  const user = await verifiedCurrentUser();
  if (user?.role === "Authority" || user?.role === "Admin") return null;
  return { ok: false, message: user ? "Tu cuenta no tiene permiso para esta acción." : "Iniciá sesión para hacer esto." };
}

function fail(err: unknown): ActionState {
  if (err instanceof ContractError) return { ok: false, message: err.message };
  console.error(err);
  return { ok: false, message: err instanceof Error ? err.message : "Error inesperado" };
}

/** El ejecutor (municipalidad u ONG) pide un pago contra una partida. */
export async function requestExpense(_prev: ActionState, form: FormData): Promise<ActionState> {
  const slug = String(form.get("executor"));
  const denied = await requireSigner("executor", slug);
  if (denied) return denied;
  const budgetId = Number(form.get("budgetId"));
  const lineCode = String(form.get("lineCode") ?? "");
  const supplier = String(form.get("supplier") ?? "");
  const amount = Number(String(form.get("amount") ?? "").replace(/[^\d.]/g, ""));
  const description = String(form.get("description") ?? "").trim();
  const invoiceHash = String(form.get("invoiceHash") ?? "");

  if (!isExecutor(slug)) return { ok: false, message: "Institución desconocida." };
  if (!budgetId || !lineCode || !supplier) return { ok: false, message: "Falta elegir presupuesto, partida y proveedor." };
  if (!(amount > 0)) return { ok: false, message: "El monto debe ser mayor a cero." };
  if (!description) return { ok: false, message: "Falta la descripción del bien o servicio." };
  if (!/^[0-9a-f]{64}$/.test(invoiceHash)) return { ok: false, message: "Falta la huella de la factura." };

  try {
    const kp = signers.executor(slug);
    const { hash, value } = await invoke(kp, "request_expense", [
      sv.address(kp.publicKey()),
      sv.u64(budgetId),
      sv.str(lineCode),
      sv.address(supplier),
      sv.colones(amount),
      sv.bytes32(invoiceHash),
      sv.str(description),
    ]);
    updateTag("chain");
    return { ok: true, message: `Solicitud #${value} registrada. Queda pendiente de revisión.`, hash };
  } catch (err) {
    return fail(err);
  }
}

/** El fiscalizador aprueba o rechaza. El puntaje se recalcula en el servidor. */
export async function reviewExpense(_prev: ActionState, form: FormData): Promise<ActionState> {
  const denied = await requireSigner("fiscalizador");
  if (denied) return denied;
  const id = Number(form.get("expenseId"));
  const approve = form.get("decision") === "approve";
  const note = String(form.get("note") ?? "").trim();

  try {
    const state = await getChainState();
    const expense = state.expenses.find((e) => e.id === id);
    if (!expense) return { ok: false, message: "El gasto no existe." };
    const budget = state.budgets.find((b) => b.id === expense.budgetId);
    const context = state.expenses.filter(
      (e) => state.budgets.find((b) => b.id === e.budgetId)?.institution === budget?.institution,
    );
    const risk = await scoreExpense({
      expense,
      supplierName: state.actors[expense.supplier]?.name ?? "el proveedor",
      context,
    });

    const { hash } = await invoke(signers.fiscalizador(), "review_expense", [
      sv.u64(id),
      sv.bool(approve),
      sv.u32(risk.score),
      sv.str(note),
    ]);
    updateTag("chain");
    return {
      ok: true,
      message: approve ? `Gasto #${id} aprobado (riesgo ${risk.score}/100).` : `Gasto #${id} rechazado.`,
      hash,
    };
  } catch (err) {
    return fail(err);
  }
}

/** El ejecutor paga un gasto aprobado: el contrato transfiere CRC al proveedor. */
export async function executeExpense(_prev: ActionState, form: FormData): Promise<ActionState> {
  const slug = String(form.get("executor"));
  const denied = await requireSigner("executor", slug);
  if (denied) return denied;
  const id = Number(form.get("expenseId"));
  if (!isExecutor(slug)) return { ok: false, message: "Institución desconocida." };
  try {
    const kp = signers.executor(slug);
    const { hash } = await invoke(kp, "execute_expense", [sv.address(kp.publicKey()), sv.u64(id)]);
    updateTag("chain");
    return { ok: true, message: `Pago del gasto #${id} ejecutado en Stellar.`, hash };
  } catch (err) {
    return fail(err);
  }
}

/** La institución firma el acta de recepción: el contrato libera la retención al proveedor. */
export async function confirmDelivery(_prev: ActionState, form: FormData): Promise<ActionState> {
  const slug = String(form.get("executor"));
  const denied = await requireSigner("executor", slug);
  if (denied) return denied;
  const id = Number(form.get("expenseId"));
  const deliveryHash = String(form.get("deliveryHash") ?? "");
  if (!isExecutor(slug)) return { ok: false, message: "Institución desconocida." };
  if (!/^[0-9a-f]{64}$/.test(deliveryHash)) return { ok: false, message: "Falta la huella del acta de recepción." };
  try {
    const kp = signers.executor(slug);
    const { hash } = await invoke(kp, "confirm_delivery", [
      sv.address(kp.publicKey()),
      sv.u64(id),
      sv.bytes32(deliveryHash),
    ]);
    updateTag("chain");
    return { ok: true, message: `Acta registrada: se liberó la retención del gasto #${id}.`, hash };
  } catch (err) {
    return fail(err);
  }
}

/** El fiscalizador no libera la retención porque la entrega falló. El motivo queda en la cadena. */
export async function withholdRetention(_prev: ActionState, form: FormData): Promise<ActionState> {
  const denied = await requireSigner("fiscalizador");
  if (denied) return denied;
  const id = Number(form.get("expenseId"));
  const reason = String(form.get("reason") ?? "").trim();
  try {
    const { hash } = await invoke(signers.fiscalizador(), "withhold_retention", [sv.u64(id), sv.str(reason)]);
    updateTag("chain");
    return { ok: true, message: `La retención del gasto #${id} volvió a la partida.`, hash };
  } catch (err) {
    return fail(err);
  }
}

/** El fiscalizador cancela un gasto solicitado o aprobado y libera su reserva en la partida. */
export async function cancelExpense(_prev: ActionState, form: FormData): Promise<ActionState> {
  const denied = await requireSigner("fiscalizador");
  if (denied) return denied;
  const id = Number(form.get("expenseId"));
  const reason = String(form.get("reason") ?? "").trim();
  if (!Number.isInteger(id) || id <= 0) return { ok: false, message: "ID de gasto inválido." };
  if (!reason) return { ok: false, message: "Escribí el motivo para cancelar el gasto." };
  try {
    const { hash } = await invoke(signers.fiscalizador(), "cancel_expense", [sv.u64(id), sv.str(reason)]);
    updateTag("chain");
    return { ok: true, message: `Gasto #${id} cancelado: la reserva volvió a la partida.`, hash };
  } catch (err) {
    return fail(err);
  }
}

export type VerifyMatch = {
  found: true;
  hash: string;
  kind: "factura" | "acta";
  expenseId: number;
  budgetId: number;
  budgetName: string;
  description: string;
  institution: string;
  supplier: string;
  supplierId: string;
  amount: number;
  status: string;
  /** Transacción donde quedó registrada la huella, si el evento todavía es visible. */
  txHash: string | null;
  at: string | null;
};
export type VerifyResult = null | { found: false; hash: string } | VerifyMatch;

/** Busca la huella de un documento en el contrato: ¿es la factura o el acta de algún gasto? */
export async function verifyDocument(hash: string): Promise<VerifyResult> {
  if (!/^[0-9a-f]{64}$/.test(hash)) return null;
  const expenseId = await findDocument(hash);
  if (expenseId === null) return { found: false, hash };
  const s = await getChainState();
  const e = s.expenses.find((x) => x.id === expenseId);
  const b = e && s.budgets.find((x) => x.id === e.budgetId);
  if (!e || !b) return { found: false, hash };
  const kind = e.deliveryHash === hash ? "acta" : "factura";
  const ev = s.events.find(
    (x) => x.ref === String(e.id) && x.kind === (kind === "acta" ? "delivery_confirmed" : "expense_requested"),
  );
  return {
    found: true,
    hash,
    kind,
    expenseId: e.id,
    budgetId: b.id,
    budgetName: b.name,
    description: e.description,
    institution: s.actors[b.institution]?.name ?? b.institution,
    supplier: s.actors[e.supplier]?.name ?? e.supplier,
    supplierId: s.actors[e.supplier]?.legalId ?? "",
    amount: e.amount,
    status: e.status,
    txHash: ev?.txHash ?? null,
    at: ev?.closedAt ?? null,
  };
}

const colonesFrom = (v: FormDataEntryValue | null) => Number(String(v ?? "").replace(/[^\d.]/g, ""));

// ───────────── Financiador ─────────────

/** El financiador crea un presupuesto en borrador con sus partidas. */
export async function createBudget(_prev: ActionState, form: FormData): Promise<ActionState> {
  const slug = String(form.get("funder"));
  const denied = await requireSigner("funder", slug);
  if (denied) return denied;
  const institution = String(form.get("institution") ?? "");
  const name = String(form.get("name") ?? "").trim();
  const fiscalYear = Number(form.get("fiscalYear"));
  const expires = String(form.get("expiresAt") ?? "");
  const total = colonesFrom(form.get("total"));
  const codes = form.getAll("lineCode").map((v) => String(v).trim());
  const amounts = form.getAll("lineAmount").map(colonesFrom);
  const lines = codes
    .map((code, i) => ({ code, amount: amounts[i] ?? 0 }))
    .filter((l) => l.code || l.amount);

  if (!isFunder(slug)) return { ok: false, message: "Financiador desconocido." };
  if (!institution) return { ok: false, message: "Falta elegir la institución que va a ejecutar el presupuesto." };
  if (!name) return { ok: false, message: "Falta el nombre del presupuesto." };
  if (!(fiscalYear >= 2000 && fiscalYear <= 2100)) return { ok: false, message: "Año fiscal inválido." };
  if (!(total > 0)) return { ok: false, message: "El total debe ser mayor a cero." };
  if (!lines.length) return { ok: false, message: "Hace falta al menos una partida." };
  if (lines.some((l) => !l.code || !(l.amount > 0))) {
    return { ok: false, message: "Cada partida necesita un código y un monto mayor a cero." };
  }
  // Fin del día elegido, hora de Costa Rica (UTC-6, sin horario de verano).
  const expiresAt = Math.floor(new Date(`${expires}T23:59:59-06:00`).getTime() / 1000);
  if (!Number.isFinite(expiresAt)) return { ok: false, message: "Falta la fecha de vencimiento." };

  try {
    const kp = signers.funder(slug);
    const { hash, value } = await invoke(kp, "create_budget", [
      sv.address(kp.publicKey()),
      sv.address(institution),
      sv.str(name),
      sv.u32(fiscalYear),
      sv.colones(total),
      sv.u64(expiresAt),
      sv.lines(lines),
    ]);
    updateTag("chain");
    return { ok: true, message: `Presupuesto #${value} creado en borrador. Falta que el fiscalizador lo apruebe.`, hash };
  } catch (err) {
    return fail(err);
  }
}

/** Simula el depósito del financiador en la tesorería del contrato. */
export async function depositTreasury(_prev: ActionState, form: FormData): Promise<ActionState> {
  const denied = await requireDepositor();
  if (denied) return denied;
  const amount = colonesFrom(form.get("amount"));
  if (!(amount > 0) || amount > 1_000_000_000) {
    return { ok: false, message: "El depósito debe ser mayor a cero y de hasta ₡1 000M." };
  }
  try {
    const { hash } = await depositToTreasury(amount);
    updateTag("chain");
    return { ok: true, message: "Depósito acreditado en la tesorería del contrato.", hash };
  } catch (err) {
    return fail(err);
  }
}

// ───────────── Fiscalizador: presupuestos ─────────────

export async function approveBudget(_prev: ActionState, form: FormData): Promise<ActionState> {
  const denied = await requireSigner("fiscalizador");
  if (denied) return denied;
  const id = Number(form.get("budgetId"));
  try {
    const { hash } = await invoke(signers.fiscalizador(), "approve_budget", [sv.u64(id)]);
    updateTag("chain");
    return { ok: true, message: `Presupuesto #${id} aprobado: ya se puede ejecutar.`, hash };
  } catch (err) {
    return fail(err);
  }
}

/** Modificación presupuestaria: mover saldo libre de una partida a otra. */
export async function modifyBudget(_prev: ActionState, form: FormData): Promise<ActionState> {
  const denied = await requireSigner("fiscalizador");
  if (denied) return denied;
  const id = Number(form.get("budgetId"));
  const from = String(form.get("fromCode") ?? "");
  const to = String(form.get("toCode") ?? "");
  const amount = colonesFrom(form.get("amount"));
  if (!from || !to || from === to) return { ok: false, message: "Hay que elegir dos partidas distintas." };
  if (!(amount > 0)) return { ok: false, message: "El monto debe ser mayor a cero." };
  try {
    const { hash } = await invoke(signers.fiscalizador(), "modify_budget", [
      sv.u64(id),
      sv.str(from),
      sv.str(to),
      sv.colones(amount),
    ]);
    updateTag("chain");
    return { ok: true, message: `Se movieron fondos de ${from} a ${to}.`, hash };
  } catch (err) {
    return fail(err);
  }
}

export async function closeBudget(_prev: ActionState, form: FormData): Promise<ActionState> {
  const denied = await requireSigner("fiscalizador");
  if (denied) return denied;
  const id = Number(form.get("budgetId"));
  try {
    const { hash, value } = await invoke(signers.fiscalizador(), "close_budget", [sv.u64(id)]);
    updateTag("chain");
    const burned = Number(value) / 10_000_000;
    return {
      ok: true,
      message: `Presupuesto #${id} cerrado. Sin ejecutar: ₡${burned.toLocaleString("es-CR")}.`,
      hash,
    };
  } catch (err) {
    return fail(err);
  }
}

// ───────────── Fiscalizador: actores ─────────────

const ROLES = ["Authority", "Institution", "Supplier"] as const;

export async function registerActor(_prev: ActionState, form: FormData): Promise<ActionState> {
  const denied = await requireSigner("fiscalizador");
  if (denied) return denied;
  const role = String(form.get("role")) as (typeof ROLES)[number];
  const name = String(form.get("name") ?? "").trim();
  const legalId = String(form.get("legalId") ?? "").trim();
  const generate = form.get("generate") === "on";
  let address = String(form.get("address") ?? "").trim();

  if (!ROLES.includes(role)) return { ok: false, message: "Rol inválido." };
  if (!name || !legalId) return { ok: false, message: "Nombre y cédula jurídica son obligatorios." };
  if (generate && role !== "Supplier") {
    return { ok: false, message: "Solo se generan cuentas de prueba para proveedores." };
  }
  if (!generate && !StrKey.isValidEd25519PublicKey(address)) {
    return { ok: false, message: "La dirección debe ser una cuenta de Stellar (empieza con G)." };
  }

  try {
    if (generate) address = await createSupplierAccount();
    const { hash } = await invoke(signers.fiscalizador(), "register_actor", [
      sv.address(address),
      sv.role(role),
      sv.str(name),
      sv.str(legalId),
    ]);
    updateTag("chain");
    return { ok: true, message: `${name} quedó registrado.`, hash };
  } catch (err) {
    return fail(err);
  }
}

export async function revokeActor(_prev: ActionState, form: FormData): Promise<ActionState> {
  const denied = await requireSigner("fiscalizador");
  if (denied) return denied;
  const address = String(form.get("address") ?? "");
  try {
    const { hash } = await invoke(signers.fiscalizador(), "revoke_actor", [sv.address(address)]);
    updateTag("chain");
    return { ok: true, message: "Actor inhabilitado: ya no puede recibir ni solicitar pagos.", hash };
  } catch (err) {
    return fail(err);
  }
}

export async function extendBudgetTtl(_prev: ActionState, form: FormData): Promise<ActionState> {
  const denied = await requireSigner("fiscalizador");
  if (denied) return denied;
  const id = Number(form.get("budgetId"));
  if (!Number.isInteger(id) || id <= 0) return { ok: false, message: "ID de presupuesto inválido." };
  try {
    const { hash } = await invoke(signers.fiscalizador(), "extend_budget_ttl", [sv.u64(id)]);
    updateTag("chain");
    return { ok: true, message: `Vigencia (TTL) del presupuesto #${id} extendida.`, hash };
  } catch (err) {
    return fail(err);
  }
}

export async function extendExpenseTtl(_prev: ActionState, form: FormData): Promise<ActionState> {
  const denied = await requireSigner("fiscalizador");
  if (denied) return denied;
  const id = Number(form.get("expenseId"));
  if (!Number.isInteger(id) || id <= 0) return { ok: false, message: "ID de gasto inválido." };
  try {
    const { hash } = await invoke(signers.fiscalizador(), "extend_expense_ttl", [sv.u64(id)]);
    updateTag("chain");
    return { ok: true, message: `Vigencia (TTL) del gasto #${id} extendida.`, hash };
  } catch (err) {
    return fail(err);
  }
}
