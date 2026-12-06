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

import { Selector } from "./selector";

export function Result({ state }: { state: ActionState }) {
  if (!state) return null;
  return (
    <div
      role="status"
      className={`aviso mt-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold ${state.ok ? "bg-emerald-50 text-emerald-900" : "bg-rose-50 text-rose-900"}`}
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
          Ver ↗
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

export const input = "campo";
export const label = "lab";
const Gira = () => <span className="gira" aria-hidden />;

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
  const [lineCode, setLineCode] = useState("");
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
        <Selector name="budgetId" label="Presupuesto" value={String(budgetId)} onChange={(v) => { setBudgetId(Number(v)); setLineCode(""); }}
          options={budgets.map((b) => ({ value: String(b.id), label: b.name }))} />
        <Selector name="lineCode" label="Partida" value={lineCode || lines[0]?.code || ""} onChange={setLineCode}
          options={[...lines.map((l) => ({ value: l.code, label: l.code, hint: crcShort(l.available) })), { value: "9.99.99 Partida inexistente", label: "9.99.99 Inexistente", hint: "prueba" }]} />
        <Selector name="supplier" label="Proveedor" value={supplier} onChange={setSupplier}
          options={suppliers.map((s) => ({ value: s.address, label: s.name }))} />
        <div>
          <label className={label} htmlFor="amount">Monto (₡)</label>
          <input id="amount" name="amount" inputMode="numeric" placeholder="25000000" className={input} value={amount} onChange={(e) => setAmount(e.target.value)} required />
        </div>
      </div>
      <div>
        <label className={label} htmlFor="description">Descripción</label>
        <input id="description" name="description" placeholder="Recarpeteo ruta cantonal 1-01-045" className={input} value={description} onChange={(e) => setDescription(e.target.value)} required />
      </div>
      <div className="rounded-2xl border-[1.5px] border-dashed border-edge bg-mist/60 p-3.5">
        <p className="lab !mb-2" title="Solo se guarda su huella SHA-256; el archivo no sale de tu equipo.">Factura</p>
        <div className="flex flex-wrap items-center gap-2">
          <label className="btn btn-sec btn-sm cursor-pointer">
            Subir archivo
            <input type="file" accept=".pdf,.xml,image/*" onChange={(e) => onFile(e.target.files?.[0])} className="sr-only" />
          </label>
          <button type="button" onClick={sampleInvoice} className="btn btn-sec btn-sm">Usar ejemplo</button>
        </div>
        {hash && (
          <p className="mt-2 break-all font-mono text-xs text-muted">
            {hash} <span className="font-sans">· {hashSource.split(" (")[0]}</span>
          </p>
        )}
      </div>
      <button disabled={pending || !hash} className="btn w-full sm:w-auto">
        {pending ? <><Gira /> Enviando…</> : "Solicitar pago"}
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
        className={`${input} !min-h-[72px]`}
        placeholder={score >= 70 ? "Justificación (obligatoria)" : "Nota (opcional)"}
      />
      <div className="flex flex-wrap gap-2">
        <button name="decision" value="approve" disabled={pending} className="btn flex-1 sm:flex-none">
          Aprobar
        </button>
        <button name="decision" value="reject" disabled={pending} className="btn btn-rojo flex-1 sm:flex-none">
          Rechazar
        </button>
        {pending && <span className="flex items-center gap-2 self-center text-sm text-muted"><Gira /> Enviando…</span>}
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
      <button disabled={pending} className="btn btn-sm">
        {pending ? <><Gira /> Pagando…</> : "Pagar"}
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
    <form action={action} className="mt-3 w-full rounded-2xl border-[1.5px] border-dashed border-edge bg-mist/60 p-3.5">
      <input type="hidden" name="executor" value={executor} />
      <input type="hidden" name="expenseId" value={expenseId} />
      <input type="hidden" name="deliveryHash" value={hash} />
      <p className="lab !mb-2" title="Solo se registra la huella del documento.">Acta de recepción · libera {crcShort(retained)}</p>
      <div className="flex flex-wrap items-center gap-2">
        <label className="btn btn-sec btn-sm cursor-pointer">
          Subir acta
          <input type="file" accept=".pdf,image/*" onChange={(e) => onFile(e.target.files?.[0])} className="sr-only" />
        </label>
        <button type="button" onClick={sample} className="btn btn-sec btn-sm">Usar ejemplo</button>
        <button disabled={pending || !hash} className="btn btn-sm">
          {pending ? <><span className="gira" aria-hidden /> Firmando…</> : "Firmar acta"}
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
      <button disabled={pending} className="btn btn-rojo">
        {pending ? "Enviando…" : "No liberar retención"}
      </button>
      <div className="w-full"><Result state={state} /></div>
    </form>
  );
}
