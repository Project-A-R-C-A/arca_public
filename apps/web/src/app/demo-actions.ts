"use server";

import { updateTag } from "next/cache";
import { createHash, randomBytes } from "node:crypto";

import { Keypair } from "@stellar/stellar-sdk";

import { ContractError, getChainState, invoke, signers, sv } from "@/lib/chain";
import { DEMO_LINE, DEMO_PAYMENT, demoBudget, ensureDemoFunds } from "@/lib/demo";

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
      supplierAddress: string;
      balanceBefore: number;
      balanceAfter: number;
      lineCode: string;
      invoiceHash: string;
      amount: number;
      paid: number;
      steps: DemoStep[];
    }
  | { ok: false; scenario: Scenario; rule: string; message: string };


const RULE: Record<Exclude<Scenario, "valid">, string> = {
  unknown_supplier: "Only authorized suppliers get paid",
  over_budget: "You cannot spend more than the line's allocation",
  wrong_line: "Money is only used on approved budget lines",
  reused_invoice: "An invoice cannot be charged twice",
};

/**
 * Intenta pagar desde el presupuesto #1 de la municipalidad. Cada regla la valida el contrato en Stellar,
 * no este servidor: si una regla no se cumple, la transacción no pasa y no se mueve ni un colón.
 */
export async function attemptPayment(scenario: Scenario): Promise<DemoResult> {
  if (scenario === "valid") {
    try {
      await ensureDemoFunds();
    } catch (err) {
      console.error("No se pudo renovar el presupuesto de la demo", err);
    }
  }
  const s = await getChainState();
  const budget = demoBudget(s);
  const line = budget?.lines.find((l) => l.code === DEMO_LINE);
  const supplierAddr = Object.values(s.actors).find((a) => a.role === "Supplier" && a.active && a.name.startsWith("Constructora"))?.address;
  if (!budget || !line || !supplierAddr) {
    return { ok: false, scenario, rule: "Demo", message: "Demo budget not found. Run scripts/deploy-testnet.sh." };
  }
  const BUDGET_ID = budget.id;

  let supplier = supplierAddr;
  let lineCode = DEMO_LINE;
  let amount = DEMO_PAYMENT;
  let invoice = createHash("sha256").update(`factura-demo|${Date.now()}|${randomBytes(8).toString("hex")}`).digest("hex");
  const WORKS = [
    "Señalización vial ruta 1-01-045",
    "Demarcación de pasos peatonales frente a la escuela",
    "Reparación de alcantarilla en calle Los Pinos",
    "Bacheo de emergencia en ruta cantonal 1-01-012",
    "Barandas de seguridad en el puente del río Seco",
  ];
  // Se rotan en orden para que la lista pública no repita la misma obra seguida.
  let description = WORKS[s.expenses.length % WORKS.length];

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
    const used = s.expenses.find((e) => e.invoiceHash);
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
    steps.push({ label: "The contract validated the rules and reserved the amount", hash: req.hash });

    const review = await invoke(signers.fiscalizador(), "review_expense", [
      sv.u64(expenseId),
      sv.bool(true),
      sv.u32(10),
      sv.str("Demo: pago dentro de las reglas"),
    ]);
    steps.push({ label: "Authorization signed", hash: review.hash });

    const pay = await invoke(muni, "execute_expense", [sv.address(muni.publicKey()), sv.u64(expenseId)]);
    steps.push({ label: "The contract paid the supplier directly", hash: pay.hash });

    updateTag("chain");
    const after = await getChainState();
    const exp = after.expenses.find((e) => e.id === expenseId);
    return {
      ok: true,
      scenario,
      expenseId,
      supplier: s.actors[supplier]?.name ?? supplier,
      supplierAddress: supplier,
      balanceBefore: s.balances[supplier] ?? 0,
      balanceAfter: after.balances[supplier] ?? 0,
      lineCode,
      invoiceHash: invoice,
      amount,
      paid: exp ? amount - exp.retained : amount,
      steps,
    };
  } catch (err) {
    if (steps.length > 0) updateTag("chain");
    const message = err instanceof ContractError ? err.message : err instanceof Error ? err.message : "Unexpected error";
    return { ok: false, scenario, rule: scenario === "valid" ? "Payment" : RULE[scenario], message };
  }
}
