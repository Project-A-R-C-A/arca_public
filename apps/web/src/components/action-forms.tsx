"use client";

import { useActionState, useMemo, useState } from "react";

import {
  confirmDelivery,
  executeExpense,
  requestExpense,
  reviewExpense,
  withholdRetention,
  type ActionState,
} from "@/app/actions";
import { crcShort } from "@/lib/format";

export function Result({ state }: { state: ActionState }) {
  if (!state) return null;
  return (
    <div
      role="status"
      className={`mt-3 rounded-lg px-3 py-2 text-sm ${state.ok ? "bg-emerald-50 text-emerald-900" : "bg-rose-50 text-rose-900"}`}
    >
      {state.ok ? "✓ " : "✕ "}
      {state.message}
      {state.hash && (
        <a
          className="ml-2 font-medium underline"
          href={`https://stellar.expert/explorer/testnet/tx/${state.hash}`}
          target="_blank"
          rel="noreferrer"
        >
          Ver en Stellar ↗
        </a>
      )}
    </div>
  );
}

export async function sha256Hex(data: ArrayBuffer | string): Promise<string> {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : new Uint8Array(data);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const input =
  "w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";
export const label = "mb-1 block text-sm font-medium text-ink";

export interface BudgetOption {
  id: number;
  name: string;
  lines: { code: string; available: number }[];
}

export function RequestForm({
  executor,
  budgets,
  suppliers,
}: {
  executor: string;
  budgets: BudgetOption[];
  suppliers: { address: string; name: string }[];
}) {
  const [state, action, pending] = useActionState(requestExpense, null);
  const [budgetId, setBudgetId] = useState(budgets[0]?.id ?? 0);
  const [supplier, setSupplier] = useState(suppliers[0]?.address ?? "");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [hash, setHash] = useState("");
  const [hashSource, setHashSource] = useState("");
  const lines = useMemo(() => budgets.find((b) => b.id === budgetId)?.lines ?? [], [budgets, budgetId]);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setHash(await sha256Hex(await file.arrayBuffer()));
    setHashSource(file.name);
  }

  async function sampleInvoice() {
    setHash(await sha256Hex(`factura|${supplier}|${amount}|${description}`));
    setHashSource("factura de ejemplo (proveedor + monto + descripción)");
  }

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="executor" value={executor} />
      <input type="hidden" name="invoiceHash" value={hash} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="budgetId">Presupuesto</label>
          <select id="budgetId" name="budgetId" className={input} value={budgetId} onChange={(e) => setBudgetId(Number(e.target.value))}>
            {budgets.map((b) => (
              <option key={b.id} value={b.id}>#{b.id} · {b.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={label} htmlFor="lineCode">Partida</label>
          <select id="lineCode" name="lineCode" className={input} key={budgetId}>
            {lines.map((l) => (
              <option key={l.code} value={l.code}>{l.code} · {crcShort(l.available)} disp.</option>
            ))}
            <option value="9.99.99 Partida inexistente">9.99.99 Partida inexistente (para probar el rechazo)</option>
          </select>
        </div>
        <div>
          <label className={label} htmlFor="supplier">Proveedor</label>
          <select id="supplier" name="supplier" className={input} value={supplier} onChange={(e) => setSupplier(e.target.value)}>
            {suppliers.map((s) => (
              <option key={s.address} value={s.address}>{s.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={label} htmlFor="amount">Monto (colones)</label>
          <input id="amount" name="amount" inputMode="numeric" placeholder="25000000" className={input} value={amount} onChange={(e) => setAmount(e.target.value)} required />
        </div>
      </div>
      <div>
        <label className={label} htmlFor="description">Descripción del bien o servicio</label>
        <input id="description" name="description" placeholder="Recarpeteo ruta cantonal 1-01-045" className={input} value={description} onChange={(e) => setDescription(e.target.value)} required />
      </div>
      <div className="rounded-lg border border-dashed border-line p-3">
        <p className="text-sm font-medium text-ink">Factura</p>
        <p className="text-xs text-muted">El PDF no sale de tu computadora: solo se registra su huella SHA-256 en Stellar, y el contrato rechaza una factura repetida.</p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <input type="file" accept=".pdf,.xml,image/*" onChange={(e) => onFile(e.target.files?.[0])} className="text-sm" />
          <button type="button" onClick={sampleInvoice} className="rounded-md border border-line px-3 py-1.5 text-sm hover:border-brand">
            Usar factura de ejemplo
          </button>
        </div>
        {hash && (
          <p className="mt-2 break-all font-mono text-xs text-muted">
            {hash} <span className="font-sans">· {hashSource}</span>
          </p>
        )}
      </div>
      <button disabled={pending || !hash} className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-dark disabled:opacity-50">
        {pending ? "Firmando y enviando a Stellar…" : "Solicitar pago"}
      </button>
      <Result state={state} />
    </form>
  );
}

export function ReviewForm({ expenseId, score }: { expenseId: number; score: number }) {
  const [state, action, pending] = useActionState(reviewExpense, null);
  return (
    <form action={action} className="mt-4 space-y-3">
      <input type="hidden" name="expenseId" value={expenseId} />
      <textarea
        name="note"
        rows={2}
        className={input}
        placeholder={score >= 70 ? "Riesgo alto: para aprobar, el contrato exige una justificación escrita" : "Nota (opcional)"}
      />
      <div className="flex gap-2">
        <button name="decision" value="approve" disabled={pending} className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-dark disabled:opacity-50">
          Aprobar
        </button>
        <button name="decision" value="reject" disabled={pending} className="rounded-lg border border-rose-300 bg-white px-4 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50">
          Rechazar
        </button>
        {pending && <span className="self-center text-sm text-muted">Enviando a Stellar…</span>}
      </div>
      <Result state={state} />
    </form>
  );
}

export function ExecuteForm({ executor, expenseId }: { executor: string; expenseId: number }) {
  const [state, action, pending] = useActionState(executeExpense, null);
  return (
    <form action={action}>
      <input type="hidden" name="executor" value={executor} />
      <input type="hidden" name="expenseId" value={expenseId} />
      <button disabled={pending} className="rounded-lg bg-ink px-3 py-1.5 text-sm font-medium text-white hover:bg-black disabled:opacity-50">
        {pending ? "Pagando…" : "Ejecutar pago"}
      </button>
      <Result state={state} />
    </form>
  );
}

/** La institución sube el acta de recepción (solo su huella) para liberar la retención. */
export function DeliveryForm({ executor, expenseId, retained }: { executor: string; expenseId: number; retained: number }) {
  const [state, action, pending] = useActionState(confirmDelivery, null);
  const [hash, setHash] = useState("");
  const [source, setSource] = useState("");

  async function onFile(file: File | undefined) {
    if (!file) return;
    setHash(await sha256Hex(await file.arrayBuffer()));
    setSource(file.name);
  }
  async function sample() {
    setHash(await sha256Hex(`acta|${expenseId}|${Date.now()}`));
    setSource("acta de ejemplo");
  }

  return (
    <form action={action} className="mt-3 w-full rounded-lg border border-dashed border-line p-3">
      <input type="hidden" name="executor" value={executor} />
      <input type="hidden" name="expenseId" value={expenseId} />
      <input type="hidden" name="deliveryHash" value={hash} />
      <p className="text-sm font-medium text-ink">Acta de recepción · libera {crcShort(retained)}</p>
      <p className="text-xs text-muted">Firmala cuando recibas el bien o servicio. Solo se registra la huella del documento.</p>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <input type="file" accept=".pdf,image/*" onChange={(e) => onFile(e.target.files?.[0])} className="text-sm" />
        <button type="button" onClick={sample} className="rounded-md border border-line px-3 py-1.5 text-sm hover:border-brand">
          Usar acta de ejemplo
        </button>
        <button disabled={pending || !hash} className="rounded-lg bg-ink px-3 py-1.5 text-sm font-medium text-white hover:bg-black disabled:opacity-50">
          {pending ? "Firmando…" : "Firmar acta"}
        </button>
      </div>
      {hash && <p className="mt-2 break-all font-mono text-xs text-muted">{hash} <span className="font-sans">· {source}</span></p>}
      <Result state={state} />
    </form>
  );
}

/** El fiscalizador deja la retención en la partida cuando la entrega falló. */
export function WithholdForm({ expenseId }: { expenseId: number }) {
  const [state, action, pending] = useActionState(withholdRetention, null);
  return (
    <form
      action={action}
      className="mt-2 flex flex-wrap items-start gap-2"
      onSubmit={(e) => {
        if (!window.confirm(`¿No liberar la retención del gasto #${expenseId}? Vuelve a la partida y no se puede deshacer.`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="expenseId" value={expenseId} />
      <input name="reason" placeholder="Motivo: obra incompleta, no se entregó…" className={`${input} max-w-sm flex-1`} />
      <button disabled={pending} className="rounded-lg border border-orange-300 bg-white px-3 py-2 text-sm font-medium text-orange-800 hover:bg-orange-50 disabled:opacity-50">
        {pending ? "Enviando…" : "No liberar retención"}
      </button>
      <div className="w-full"><Result state={state} /></div>
    </form>
  );
}
