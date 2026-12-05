"use server";

import { updateTag } from "next/cache";
import { createHash, randomBytes } from "node:crypto";

import { Keypair } from "@stellar/stellar-sdk";

import { ContractError, getChainState, invoke, signers, sv } from "@/lib/chain";

/** Los intentos de pago que muestra la demo: uno que cumple las reglas y cuatro que no. */
export type Scenario = "valid" | "unknown_supplier" | "over_budget" | "wrong_line" | "reused_invoice";

export type DemoStep = { label: string; hash: string };
export type DemoResult =
  | null
  | {
      ok: true;
      scenario: Scenario;
      expenseId: number;
      supplier: string;
      amount: number;
      paid: number;
      steps: DemoStep[];
    }
  | { ok: false; scenario: Scenario; rule: string; message: string };

const BUDGET_ID = 1;
const LINE = "5.02.02 Vías de comunicación";

const RULE: Record<Exclude<Scenario, "valid">, string> = {
  unknown_supplier: "Solo se le paga a proveedores autorizados",
  over_budget: "No se gasta más de lo asignado a la partida",
  wrong_line: "El dinero solo se usa en las partidas aprobadas",
  reused_invoice: "Una factura no se cobra dos veces",
};

/**
 * Intenta pagar desde el presupuesto #1 de la municipalidad. Cada regla la valida el contrato en Stellar,
 * no este servidor: si una regla no se cumple, la transacción no pasa y no se mueve ni un colón.
 */
export async function attemptPayment(scenario: Scenario): Promise<DemoResult> {
  const s = await getChainState();
  const budget = s.budgets.find((b) => b.id === BUDGET_ID);
  const line = budget?.lines.find((l) => l.code === LINE);
  const supplierAddr = Object.values(s.actors).find((a) => a.role === "Supplier" && a.active && a.name.startsWith("Constructora"))?.address;
  if (!budget || !line || !supplierAddr) {
    return { ok: false, scenario, rule: "Demo", message: "No encontré el presupuesto de la demo. Corré scripts/deploy-testnet.sh." };
  }

  let supplier = supplierAddr;
  let lineCode = LINE;
  let amount = 2_000_000;
  let invoice = createHash("sha256").update(`factura-demo|${Date.now()}|${randomBytes(8).toString("hex")}`).digest("hex");
  let description = "Señalización vial ruta 1-01-045";

  if (scenario === "unknown_supplier") {
    supplier = Keypair.random().publicKey();
    description = "Pago a una cuenta que nadie autorizó";
  } else if (scenario === "over_budget") {
    amount = Math.ceil(line.available) + 10_000_000;
    description = "Monto mayor al saldo de la partida";
  } else if (scenario === "wrong_line") {
    lineCode = "2.99.99 Gastos de representación";
    description = "Gasto en una partida que el presupuesto no tiene";
  } else if (scenario === "reused_invoice") {
    const used = s.expenses.find((e) => e.budgetId === BUDGET_ID && e.invoiceHash);
    if (used) invoice = used.invoiceHash;
    description = "Cobrar otra vez una factura ya pagada";
  }

  const muni = signers.executor("muni");
  const steps: DemoStep[] = [];
  try {
    const req = await invoke(muni, "request_expense", [
      sv.address(muni.publicKey()),
      sv.u64(BUDGET_ID),
      sv.str(lineCode),
      sv.address(supplier),
      sv.colones(amount),
      sv.bytes32(invoice),
      sv.str(description),
    ]);
    const expenseId = Number(req.value);
    steps.push({ label: "El contrato validó las reglas y reservó el monto", hash: req.hash });

    const review = await invoke(signers.fiscalizador(), "review_expense", [
      sv.u64(expenseId),
      sv.bool(true),
      sv.u32(10),
      sv.str("Demo: pago dentro de las reglas"),
    ]);
    steps.push({ label: "Autorización firmada", hash: review.hash });

    const pay = await invoke(muni, "execute_expense", [sv.address(muni.publicKey()), sv.u64(expenseId)]);
    steps.push({ label: "El contrato le pagó directo al proveedor", hash: pay.hash });

    updateTag("chain");
    const exp = (await getChainState()).expenses.find((e) => e.id === expenseId);
    return {
      ok: true,
      scenario,
      expenseId,
      supplier: s.actors[supplier]?.name ?? supplier,
      amount,
      paid: exp ? amount - exp.retained : amount,
      steps,
    };
  } catch (err) {
    if (steps.length > 0) updateTag("chain");
    const message = err instanceof ContractError ? err.message : err instanceof Error ? err.message : "Error inesperado";
    return { ok: false, scenario, rule: scenario === "valid" ? "Pago" : RULE[scenario], message };
  }
}
