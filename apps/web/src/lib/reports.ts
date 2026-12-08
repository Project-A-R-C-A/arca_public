import { paidAmount } from "./format.ts";
import type { ChainState, Expense } from "./types";

/** Un movimiento de dinero real hacia un proveedor: el pago del 90 % o la liberación de la retención. */
export interface Payment {
  at: string;
  kind: "pago" | "retencion";
  expenseId: number;
  budgetId: number;
  budget: string;
  institution: string;
  lineCode: string;
  supplier: string;
  supplierName: string;
  supplierId: string;
  description: string;
  amount: number;
  txHash: string;
}

export interface Group {
  key: string;
  label: string;
  hint?: string;
  count: number;
  paid: number;
  retained: number;
}

export interface Report {
  payments: Payment[];
  byLine: Group[];
  bySupplier: Group[];
  byMonth: Group[];
  totalPaid: number;
  totalRetained: number;
}

const UNIT = 1e7;
const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

function normalize(text: string) {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/** Filtra por presupuesto y por proveedor (nombre, cédula o dirección). */
export function selectExpenses(s: ChainState, opts: { budget?: number; q?: string }): Expense[] {
  const q = normalize(opts.q?.trim() ?? "");
  const digits = q.replace(/\D/g, "");
  return s.expenses.filter((e) => {
    if (opts.budget && e.budgetId !== opts.budget) return false;
    if (!q) return true;
    const a = s.actors[e.supplier];
    return (
      normalize(a?.name ?? "").includes(q) ||
      (digits.length >= 3 && (a?.legalId ?? "").replace(/\D/g, "").includes(digits)) ||
      e.supplier.toLowerCase() === q
    );
  });
}

export function buildReport(s: ChainState, expenses: Expense[]): Report {
  const byId = new Map(expenses.map((e) => [String(e.id), e]));
  const budgetOf = (id: number) => s.budgets.find((b) => b.id === id);

  const payments: Payment[] = [];
  for (const ev of s.events) {
    if (ev.kind !== "expense_executed" && ev.kind !== "delivery_confirmed") continue;
    const e = byId.get(ev.ref);
    if (!e) continue;
    const b = budgetOf(e.budgetId);
    const a = s.actors[e.supplier];
    payments.push({
      at: ev.closedAt,
      kind: ev.kind === "expense_executed" ? "pago" : "retencion",
      expenseId: e.id,
      budgetId: e.budgetId,
      budget: b?.name ?? `#${e.budgetId}`,
      institution: s.actors[b?.institution ?? ""]?.name ?? "",
      lineCode: e.lineCode,
      supplier: e.supplier,
      supplierName: a?.name ?? e.supplier,
      supplierId: a?.legalId ?? "",
      description: e.description,
      amount: Number(ev.data.amount) / UNIT,
      txHash: ev.txHash,
    });
  }
  payments.sort((x, y) => x.at.localeCompare(y.at));

  // Partidas y proveedores salen del estado del contrato (no dependen de que el RPC aún guarde los eventos).
  const group = (keyOf: (e: Expense) => string, labelOf: (k: string) => { label: string; hint?: string }) => {
    const m = new Map<string, Group>();
    for (const e of expenses) {
      const paid = paidAmount(e);
      if (paid === 0 && e.status !== "Executed") continue;
      const k = keyOf(e);
      const g = m.get(k) ?? { key: k, ...labelOf(k), count: 0, paid: 0, retained: 0 };
      g.count += 1;
      g.paid += paid;
      if (e.status === "Executed") g.retained += e.retained;
      m.set(k, g);
    }
    return [...m.values()].sort((x, y) => y.paid - x.paid);
  };
  const byLine = group((e) => e.lineCode, (k) => ({ label: k }));
  const bySupplier = group(
    (e) => e.supplier,
    (k) => ({ label: s.actors[k]?.name ?? k, hint: s.actors[k]?.legalId ? `céd. ${s.actors[k].legalId}` : undefined }),
  );

  const months = new Map<string, Group>();
  for (const p of payments) {
    const d = new Date(p.at);
    const k = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    const g = months.get(k) ?? { key: k, label: `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`, count: 0, paid: 0, retained: 0 };
    g.count += 1;
    g.paid += p.amount;
    months.set(k, g);
  }
  const byMonth = [...months.values()].sort((x, y) => x.key.localeCompare(y.key));

  return {
    payments,
    byLine,
    bySupplier,
    byMonth,
    totalPaid: byLine.reduce((a, g) => a + g.paid, 0),
    totalRetained: byLine.reduce((a, g) => a + g.retained, 0),
  };
}

function cell(v: string | number) {
  const t = String(v);
  return /[",\n;]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

export function paymentsCsv(r: Report): string {
  const head = ["fecha", "tipo", "gasto", "presupuesto", "institucion", "partida", "proveedor", "cedula", "concepto", "monto_crc", "tx"];
  const rows = r.payments.map((p) => [
    p.at,
    p.kind === "pago" ? "pago 90%" : "retencion 10%",
    p.expenseId,
    `#${p.budgetId} ${p.budget}`,
    p.institution,
    p.lineCode,
    p.supplierName,
    p.supplierId,
    p.description,
    p.amount.toFixed(2),
    p.txHash,
  ]);
  return "﻿" + [head, ...rows].map((row) => row.map(cell).join(",")).join("\n") + "\n";
}
