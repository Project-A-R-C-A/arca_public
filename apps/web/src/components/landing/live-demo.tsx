"use client";

import { useState } from "react";

import { useLocale } from "@/components/i18n-provider";
import { pick } from "@/lib/i18n";

const BUDGET = 100_000_000;

type Attempt = {
  supplier: string;
  conceptEs: string;
  conceptEn: string;
  amount: number;
  authorized: boolean;
  kind?: "duplicate" | "risk";
};

// Proveedores y montos ficticios. Cada clic toma el siguiente intento.
const ATTEMPTS: Attempt[] = [
  {
    supplier: "Constructora Río Claro",
    conceptEs: "Asfaltado, calle principal",
    conceptEn: "Main street paving",
    amount: 18_000_000,
    authorized: true,
  },
  {
    supplier: "Eventos y Banquetes Aurora",
    conceptEs: "Almuerzo de inauguración",
    conceptEn: "Inauguration banquet",
    amount: 6_500_000,
    authorized: false,
  },
  {
    supplier: "Asfaltos del Valle",
    conceptEs: "Bacheo, barrio norte",
    conceptEn: "North neighborhood pothole repair",
    amount: 12_000_000,
    authorized: true,
  },
  {
    supplier: "Importadora Delta",
    conceptEs: "Vehículos de lujo",
    conceptEn: "Luxury vehicles",
    amount: 40_000_000,
    authorized: false,
  },
  {
    supplier: "Constructora Río Claro",
    conceptEs: "Cunetas y alcantarillado",
    conceptEn: "Gutters and storm drains",
    amount: 9_000_000,
    authorized: true,
  },
  {
    supplier: "Asfaltos del Valle",
    conceptEs: "Bacheo, barrio norte (misma factura)",
    conceptEn: "North neighborhood pothole repair (duplicate invoice)",
    amount: 12_000_000,
    authorized: true,
    kind: "duplicate",
  },
  {
    supplier: "Asfaltos del Valle",
    conceptEs: "Bacheo calle La Esperanza (ampliación)",
    conceptEn: "La Esperanza St. patching (expansion)",
    amount: 15_000_000,
    authorized: true,
    kind: "risk",
  },
];

type ReasonKey = "duplicate" | "risk" | "unauthorized" | "insufficient";
type Row = Attempt & { id: number; status: "ok" | "blocked"; reasonKey?: ReasonKey };

const REASONS: Record<ReasonKey, { es: string; en: string }> = {
  duplicate: {
    es: "Esta factura ya se usó en otro pago.",
    en: "This invoice was already used in another payment.",
  },
  risk: {
    es: "Alerta de riesgo alto (94/100): cuesta 233 % más que lo habitual. Sale solo si una persona lo justifica por escrito.",
    en: "High-risk alert (94/100): 233% higher than usual. Releases only if a reviewer records a written justification.",
  },
  unauthorized: {
    es: "Este proveedor no está autorizado para este fin.",
    en: "This supplier is not authorized for this budget purpose.",
  },
  insufficient: {
    es: "El monto supera lo que queda del presupuesto.",
    en: "The amount exceeds the remaining budget balance.",
  },
};

const money = (v: number) => `₡${v.toLocaleString("es-CR").replace(/\u00a0/g, " ")}`;

export function LiveDemo() {
  const { locale } = useLocale();
  const [rows, setRows] = useState<Row[]>([]);
  const [count, setCount] = useState(0);

  const spent = rows.filter((r) => r.status === "ok").reduce((a, r) => a + r.amount, 0);
  const left = BUDGET - spent;
  const last = rows[0];

  function simulate() {
    const a = ATTEMPTS[count % ATTEMPTS.length];
    let row: Row;
    if (a.kind === "duplicate") {
      row = { ...a, id: count, status: "blocked", reasonKey: "duplicate" };
    } else if (a.kind === "risk") {
      row = { ...a, id: count, status: "blocked", reasonKey: "risk" };
    } else if (!a.authorized) {
      row = { ...a, id: count, status: "blocked", reasonKey: "unauthorized" };
    } else if (a.amount > left) {
      row = { ...a, id: count, status: "blocked", reasonKey: "insufficient" };
    } else {
      row = { ...a, id: count, status: "ok" };
    }
    setRows((r) => [row, ...r].slice(0, 6));
    setCount((c) => c + 1);
  }

  function reset() {
    setRows([]);
    setCount(0);
  }

  return (
    <div className="c-card overflow-hidden border border-edge bg-white shadow-[0_40px_80px_-50px_rgba(43,11,23,0.6)]">
      <div className="border-b border-edge p-5 sm:p-6">
        <p className="text-sm text-slate-blue">{pick(locale, "Presupuesto aprobado", "Approved budget")}</p>
        <p className="mt-1 text-2xl font-semibold tabular-nums text-ink sm:text-3xl">
          {money(BUDGET)}{" "}
          <span className="text-base font-normal text-slate-blue">
            {pick(locale, "para reparación de calles", "for road repairs")}
          </span>
        </p>
        <div
          className="mt-4 h-3 overflow-hidden rounded-full bg-edge/70"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={BUDGET}
          aria-valuenow={spent}
          aria-label={pick(locale, "Presupuesto ejecutado", "Executed budget")}
        >
          <div className="h-full rounded-full bg-accent transition-[width] duration-500 ease-out" style={{ width: `${(spent / BUDGET) * 100}%` }} />
        </div>
        <div className="mt-2 flex justify-between text-sm tabular-nums text-slate-blue">
          <span>{pick(locale, "Pagado", "Paid")} {money(spent)}</span>
          <span>{pick(locale, "Quedan", "Remaining")} {money(left)}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-b border-edge bg-mist px-5 py-3 sm:px-6">
        <button
          onClick={simulate}
          className="c-btn btn-premium px-5 py-2.5 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {pick(locale, "Simular pago nuevo", "Simulate new payment")}
        </button>
        {rows.length > 0 && (
          <button onClick={reset} className="text-sm text-slate-blue underline-offset-4 hover:text-ink hover:underline">
            {pick(locale, "Empezar de nuevo", "Start over")}
          </button>
        )}
        <p className="text-sm text-slate-blue" aria-live="polite">
          {last
            ? last.status === "ok"
              ? pick(locale, "Pago aprobado.", "Payment approved.")
              : pick(locale, "Pago bloqueado.", "Payment blocked.")
            : pick(locale, "Cada clic intenta un pago nuevo.", "Each click simulates a new payment.")}
        </p>
      </div>

      <ul className="min-h-[19rem] divide-y divide-edge">
        {rows.length === 0 && (
          <li className="px-6 py-12 text-center text-slate-blue">
            {pick(locale, "Todavía no hay pagos. Probá simular uno.", "No payments yet. Try simulating one.")}
          </li>
        )}
        {rows.map((r) => (
          <li
            key={r.id}
            className={`demo-row relative px-5 py-4 sm:px-6 ${r.status === "ok" ? "demo-ok bg-emerald-50/60" : "demo-blocked bg-red-50"}`}
          >
            <span aria-hidden className={`absolute inset-y-0 left-0 w-1 ${r.status === "ok" ? "bg-emerald-500" : "bg-red-500"}`} />
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <p className="font-medium text-ink">{r.supplier}</p>
              <p className={`tabular-nums ${r.status === "ok" ? "text-ink" : "text-slate-blue/60 line-through"}`}>{money(r.amount)}</p>
            </div>
            <p className="text-sm text-slate-blue">{pick(locale, r.conceptEs, r.conceptEn)}</p>
            {r.status === "ok" ? (
              <p className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700">
                <span aria-hidden className="grid size-5 place-items-center rounded-full bg-emerald-600 text-xs text-white">✓</span>
                {pick(locale, "Aprobado, cumple la regla", "Approved, complies with rules")}
              </p>
            ) : (
              <p className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-red-700">
                <span aria-hidden className="grid size-5 place-items-center rounded-full bg-red-600 text-xs text-white">✕</span>
                {pick(locale, "Pago bloqueado.", "Payment blocked.")}{" "}
                {r.reasonKey ? pick(locale, REASONS[r.reasonKey].es, REASONS[r.reasonKey].en) : null}
              </p>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
