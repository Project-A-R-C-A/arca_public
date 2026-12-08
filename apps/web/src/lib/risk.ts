// Puntaje de riesgo de una solicitud de gasto.
//
// Hoy son REGLAS BASE explicables, para que la demo funcione. El motor de IA
// real (datos de SICOP, detección de anomalías, explicación con LLM) lo construye
// Oscar Wu en services/risk-engine. Si RISK_ENGINE_URL está definida, la web le
// pregunta a ese servicio y estas reglas quedan como respaldo.
import { crcShort } from "./format.ts";
import type { Expense, RiskResult, RiskSignal } from "./types";

export const HIGH = 70; // igual que HIGH_RISK en el contrato
export const MEDIUM = 40;

/** Montos de referencia por partida (mediana ilustrativa; se reemplaza con SICOP). */
const REFERENCE: Record<string, number> = {
  "5.02.02": 21_000_000,
  "1.08.05": 4_600_000,
  "5.01.99": 11_000_000,
  "1.04.99": 3_000_000,
};
const DAY = 86_400_000;

export interface RiskInput {
  expense: Pick<Expense, "id" | "supplier" | "lineCode" | "amount" | "description" | "requestedAt">;
  supplierName: string;
  /** Otros gastos de la misma institución (leídos de la cadena). */
  context: Expense[];
}

const lineKey = (code: string) => code.trim().split(" ")[0];
const active = (e: Expense) => e.status !== "Rejected";

function similarity(a: string, b: string): number {
  // Coeficiente de Dice sobre bigramas: suficiente para "casi el mismo texto".
  const grams = (s: string) => {
    const t = s.toLowerCase().replace(/\s+/g, " ");
    const m = new Map<string, number>();
    for (let i = 0; i < t.length - 1; i++) m.set(t.slice(i, i + 2), (m.get(t.slice(i, i + 2)) ?? 0) + 1);
    return m;
  };
  const ga = grams(a);
  const gb = grams(b);
  let inter = 0;
  for (const [g, n] of ga) inter += Math.min(n, gb.get(g) ?? 0);
  const total = [...ga.values()].reduce((x, y) => x + y, 0) + [...gb.values()].reduce((x, y) => x + y, 0);
  return total ? (2 * inter) / total : 0;
}

export function baseRules({ expense, supplierName, context }: RiskInput): RiskResult {
  const others = context.filter((e) => e.id !== expense.id && active(e));
  const signals: RiskSignal[] = [];

  const ref = REFERENCE[lineKey(expense.lineCode)];
  if (ref && expense.amount > ref * 1.4) {
    const p = (expense.amount / ref - 1) * 100;
    signals.push({
      type: "sobreprecio",
      detail: `${crcShort(expense.amount)} frente a una referencia de ${crcShort(ref)} (+${p.toFixed(0)} %) en la partida ${lineKey(expense.lineCode)}`,
      weight: Math.min(60, Math.round(15 + p / 6)),
    });
  }

  const related = others.filter(
    (e) =>
      e.supplier === expense.supplier &&
      lineKey(e.lineCode) === lineKey(expense.lineCode) &&
      Math.abs(expense.requestedAt - e.requestedAt) <= 60 * DAY,
  );
  const relatedTotal = related.reduce((s, e) => s + e.amount, 0) + expense.amount;
  if (related.length && relatedTotal >= 15_000_000) {
    signals.push({
      type: "fraccionamiento",
      detail: `${related.length + 1} compras al mismo proveedor en la misma partida en 60 días suman ${crcShort(relatedTotal)}`,
      weight: 20,
    });
  }

  if (others.length >= 2) {
    const total = others.reduce((s, e) => s + e.amount, 0) + expense.amount;
    const share = (others.filter((e) => e.supplier === expense.supplier).reduce((s, e) => s + e.amount, 0) + expense.amount) / total;
    if (share >= 0.35) {
      signals.push({
        type: "concentracion_proveedor",
        detail: `El proveedor concentraría el ${(share * 100).toFixed(0)} % del gasto de la institución`,
        weight: Math.min(25, Math.round(share * 30)),
      });
    }
  }

  const twin = others.find((e) => e.supplier === expense.supplier && similarity(e.description, expense.description) >= 0.75);
  if (twin) {
    signals.push({
      type: "objeto_similar",
      detail: `Descripción casi igual a un gasto previo: «${twin.description}»`,
      weight: 15,
    });
  }

  if (others.length && others.every((e) => e.supplier !== expense.supplier)) {
    signals.push({ type: "proveedor_nuevo", detail: "Primera contratación de este proveedor con la institución", weight: 8 });
  }

  const score = Math.min(100, 5 + signals.reduce((s, x) => s + x.weight, 0));
  const level = score >= HIGH ? "alto" : score >= MEDIUM ? "medio" : "bajo";
  const main = [...signals].sort((a, b) => b.weight - a.weight)[0];
  const explanation = main
    ? [main.detail, ...signals.filter((s) => s !== main).map((s) => s.detail.charAt(0).toLowerCase() + s.detail.slice(1))].join("; ") + "."
    : `La solicitud de ${crcShort(expense.amount)} para ${supplierName} está dentro de los rangos de referencia y no presenta patrones atípicos.`;
  const recommendedAction =
    level === "alto"
      ? "Revisión manual antes de aprobar. Una alerta no es evidencia de irregularidad."
      : level === "medio"
        ? "Verificar la documentación de respaldo antes de aprobar."
        : "Aprobar con el flujo normal.";
  return { score, level, signals, explanation, recommendedAction, source: "reglas-base" };
}

/** Usa el motor de IA si está configurado; si no responde, cae a las reglas base. */
export async function scoreExpense(input: RiskInput): Promise<RiskResult> {
  const url = process.env.RISK_ENGINE_URL;
  if (url) {
    try {
      const res = await fetch(`${url}/score`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          supplier: input.expense.supplier,
          supplier_name: input.supplierName,
          line_code: input.expense.lineCode,
          amount: input.expense.amount,
          description: input.expense.description,
          requested_at: new Date(input.expense.requestedAt).toISOString(),
          context: input.context
            .filter((e) => e.id !== input.expense.id)
            .map((e) => ({
              supplier: e.supplier,
              line_code: e.lineCode,
              amount: e.amount,
              description: e.description,
              status: e.status,
              requested_at: new Date(e.requestedAt).toISOString(),
            })),
        }),
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const r = await res.json();
        return {
          score: r.score,
          level: r.level,
          signals: r.signals,
          explanation: r.explanation,
          recommendedAction: r.recommended_action,
          source: "motor-ia",
        };
      }
    } catch {
      // el motor no está corriendo: seguimos con las reglas base
    }
  }
  return baseRules(input);
}
