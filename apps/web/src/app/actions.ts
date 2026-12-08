"use server";

import { updateTag } from "next/cache";

import { ContractError, getChainState, invoke, isExecutor, signers, sv } from "@/lib/chain";
import { scoreExpense } from "@/lib/risk";

export type ActionState = { ok: boolean; message: string; hash?: string } | null;

function fail(err: unknown): ActionState {
  if (err instanceof ContractError) return { ok: false, message: err.message };
  console.error(err);
  return { ok: false, message: err instanceof Error ? err.message : "Error inesperado" };
}

/** El ejecutor (municipalidad u ONG) pide un pago contra una partida. */
export async function requestExpense(_prev: ActionState, form: FormData): Promise<ActionState> {
  const slug = String(form.get("executor"));
  const budgetId = Number(form.get("budgetId"));
  const lineCode = String(form.get("lineCode") ?? "");
  const supplier = String(form.get("supplier") ?? "");
  const amount = Number(String(form.get("amount") ?? "").replace(/[^\d.]/g, ""));
  const description = String(form.get("description") ?? "").trim();
  const invoiceHash = String(form.get("invoiceHash") ?? "");

  if (!isExecutor(slug)) return { ok: false, message: "Institución desconocida." };
  if (!budgetId || !lineCode || !supplier) return { ok: false, message: "Elegí presupuesto, partida y proveedor." };
  if (!(amount > 0)) return { ok: false, message: "El monto debe ser mayor a cero." };
  if (!description) return { ok: false, message: "Agregá una descripción del bien o servicio." };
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
