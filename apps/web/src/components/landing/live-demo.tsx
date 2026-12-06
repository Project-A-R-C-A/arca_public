"use client";

import { useState } from "react";

const BUDGET = 100_000_000;
const PURPOSE = "reparación de calles";

type Attempt = { supplier: string; concept: string; amount: number; authorized: boolean; kind?: "duplicate" | "risk" };

// Proveedores y montos ficticios. Cada clic toma el siguiente intento.
const ATTEMPTS: Attempt[] = [
  { supplier: "Constructora Río Claro", concept: "Asfaltado, calle principal", amount: 18_000_000, authorized: true },
  { supplier: "Eventos y Banquetes Aurora", concept: "Almuerzo de inauguración", amount: 6_500_000, authorized: false },
  { supplier: "Asfaltos del Valle", concept: "Bacheo, barrio norte", amount: 12_000_000, authorized: true },
  { supplier: "Importadora Delta", concept: "Vehículos de lujo", amount: 40_000_000, authorized: false },
  { supplier: "Constructora Río Claro", concept: "Cunetas y alcantarillado", amount: 9_000_000, authorized: true },
  { supplier: "Asfaltos del Valle", concept: "Bacheo, barrio norte (misma factura)", amount: 12_000_000, authorized: true, kind: "duplicate" },
  { supplier: "Asfaltos del Valle", concept: "Bacheo calle La Esperanza (ampliación)", amount: 15_000_000, authorized: true, kind: "risk" },
];

type Row = Attempt & { id: number; status: "ok" | "blocked"; reason?: string };

const money = (v: number) => `₡${v.toLocaleString("es-CR").replace(/ /g, " ")}`;

export function LiveDemo() {
  const [rows, setRows] = useState<Row[]>([]);
  const [count, setCount] = useState(0);

  const spent = rows.filter((r) => r.status === "ok").reduce((a, r) => a + r.amount, 0);
  const left = BUDGET - spent;
  const last = rows[0];

  function simulate() {
    const a = ATTEMPTS[count % ATTEMPTS.length];
    let row: Row;
    if (a.kind === "duplicate") {
      row = { ...a, id: count, status: "blocked", reason: "Esta factura ya se usó en otro pago." };
    } else if (a.kind === "risk") {
      row = { ...a, id: count, status: "blocked", reason: "Alerta de riesgo alto (94/100): cuesta 233 % más que lo habitual. Sale solo si una persona lo justifica por escrito." };
    } else if (!a.authorized) {
      row = { ...a, id: count, status: "blocked", reason: "Este proveedor no está autorizado para este fin." };
    } else if (a.amount > left) {
      row = { ...a, id: count, status: "blocked", reason: "El monto supera lo que queda del presupuesto." };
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
        <p className="text-sm text-slate-blue">Presupuesto aprobado</p>
        <p className="mt-1 text-2xl font-semibold tabular-nums text-ink sm:text-3xl">
          {money(BUDGET)} <span className="text-base font-normal text-slate-blue">para {PURPOSE}</span>
        </p>
        <div className="mt-4 h-3 overflow-hidden rounded-full bg-edge/70" role="progressbar" aria-valuemin={0} aria-valuemax={BUDGET} aria-valuenow={spent} aria-label="Presupuesto ejecutado">
          <div className="h-full rounded-full bg-accent transition-[width] duration-500 ease-out" style={{ width: `${(spent / BUDGET) * 100}%` }} />
        </div>
        <div className="mt-2 flex justify-between text-sm tabular-nums text-slate-blue">
          <span>Pagado {money(spent)}</span>
          <span>Quedan {money(left)}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-b border-edge bg-mist px-5 py-3 sm:px-6">
        <button
          onClick={simulate}
          className="c-btn btn-premium px-5 py-2.5 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Simular pago nuevo
        </button>
        {rows.length > 0 && (
          <button onClick={reset} className="text-sm text-slate-blue underline-offset-4 hover:text-ink hover:underline">
            Empezar de nuevo
          </button>
        )}
        <p className="text-sm text-slate-blue" aria-live="polite">
          {last ? (last.status === "ok" ? "Pago aprobado." : "Pago bloqueado.") : "Cada clic intenta un pago nuevo."}
        </p>
      </div>

      <ul className="min-h-[19rem] divide-y divide-edge">
        {rows.length === 0 && (
          <li className="px-6 py-12 text-center text-slate-blue">Todavía no hay pagos. Probá simular uno.</li>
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
            <p className="text-sm text-slate-blue">{r.concept}</p>
            {r.status === "ok" ? (
              <p className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700">
                <span aria-hidden className="grid size-5 place-items-center rounded-full bg-emerald-600 text-xs text-white">✓</span>
                Aprobado, cumple la regla
              </p>
            ) : (
              <p className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-red-700">
                <span aria-hidden className="grid size-5 place-items-center rounded-full bg-red-600 text-xs text-white">✕</span>
                Pago bloqueado. {r.reason}
              </p>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
