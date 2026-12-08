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
import { useLocale } from "@/components/i18n-provider";
import { crcShort } from "@/lib/format";
import { pick } from "@/lib/i18n";

import { Selector } from "./selector";

export function Result({ state }: { state: ActionState }) {
  const { locale } = useLocale();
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
          {pick(locale, "Ver ↗", "View ↗")}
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
  const { locale } = useLocale();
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
    setHashSource(
      pick(
        locale,
        "factura de ejemplo (proveedor + monto + descripción)",
        "sample invoice (supplier + amount + description)",
      ),
    );
  }

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="executor" value={executor} />
      <input type="hidden" name="invoiceHash" value={hash} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Selector
          name="budgetId"
          label={pick(locale, "Presupuesto", "Budget")}
          value={String(budgetId)}
          onChange={(v) => { setBudgetId(Number(v)); setLineCode(""); }}
          options={budgets.map((b) => ({ value: String(b.id), label: b.name }))}
        />
        <Selector
          name="lineCode"
          label={pick(locale, "Partida", "Budget line")}
          value={lineCode || lines[0]?.code || ""}
          onChange={setLineCode}
          options={[
            ...lines.map((l) => ({ value: l.code, label: l.code, hint: crcShort(l.available) })),
            {
              value: "9.99.99 Partida inexistente",
              label: pick(locale, "9.99.99 Inexistente", "9.99.99 Non-existent"),
              hint: pick(locale, "prueba", "test"),
            },
          ]}
        />
        <Selector
          name="supplier"
          label={pick(locale, "Proveedor", "Supplier")}
          value={supplier}
          onChange={setSupplier}
          options={suppliers.map((s) => ({ value: s.address, label: s.name }))}
        />
        <div>
          <label className={label} htmlFor="amount">{pick(locale, "Monto (₡)", "Amount (₡)")}</label>
          <input id="amount" name="amount" inputMode="numeric" placeholder="25000000" className={input} value={amount} onChange={(e) => setAmount(e.target.value)} required />
        </div>
      </div>
      <div>
        <label className={label} htmlFor="description">{pick(locale, "Descripción", "Description")}</label>
        <input
          id="description"
          name="description"
          placeholder={pick(locale, "Recarpeteo ruta cantonal 1-01-045", "Resurfacing cantonal route 1-01-045")}
          className={input}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />
      </div>
      <div className="rounded-2xl border-[1.5px] border-dashed border-edge bg-mist/60 p-3.5">
        <p
          className="lab !mb-2"
          title={pick(
            locale,
            "Solo se guarda su huella SHA-256; el archivo no sale de tu equipo.",
            "Only its SHA-256 fingerprint is stored; the file never leaves your device.",
          )}
        >
          {pick(locale, "Factura", "Invoice")}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <label className="btn btn-sec btn-sm cursor-pointer">
            {pick(locale, "Subir archivo", "Upload file")}
            <input type="file" accept=".pdf,.xml,image/*" onChange={(e) => onFile(e.target.files?.[0])} className="sr-only" />
          </label>
          <button type="button" onClick={sampleInvoice} className="btn btn-sec btn-sm">
            {pick(locale, "Usar ejemplo", "Use sample")}
          </button>
        </div>
        {hash && (
          <p className="mt-2 break-all font-mono text-xs text-muted">
            {hash} <span className="font-sans">· {hashSource.split(" (")[0]}</span>
          </p>
        )}
      </div>
      <button disabled={pending || !hash} className="btn w-full sm:w-auto">
        {pending ? <><Gira /> {pick(locale, "Enviando…", "Submitting…")}</> : pick(locale, "Solicitar pago", "Request payment")}
      </button>
      <Result state={state} />
    </form>
  );
}

export function ReviewForm({ expenseId, score }: { expenseId: number; score: number }) {
  const { locale } = useLocale();
  const [state, action, pending] = useActionState(reviewExpense, null);
  return (
    <form action={action} className="mt-4 space-y-3">
      <input type="hidden" name="expenseId" value={expenseId} />
      <textarea
        name="note"
        rows={2}
        className={`${input} !min-h-[72px]`}
        placeholder={
          score >= 70
            ? pick(locale, "Justificación (obligatoria)", "Justification (required)")
            : pick(locale, "Nota (opcional)", "Note (optional)")
        }
      />
      <div className="flex flex-wrap gap-2">
        <button name="decision" value="approve" disabled={pending} className="btn flex-1 sm:flex-none">
          {pick(locale, "Aprobar", "Approve")}
        </button>
        <button name="decision" value="reject" disabled={pending} className="btn btn-rojo flex-1 sm:flex-none">
          {pick(locale, "Rechazar", "Reject")}
        </button>
        {pending && (
          <span className="flex items-center gap-2 self-center text-sm text-muted">
            <Gira /> {pick(locale, "Enviando…", "Submitting…")}
          </span>
        )}
      </div>
      <Result state={state} />
    </form>
  );
}

export function ExecuteForm({ executor, expenseId }: { executor: string; expenseId: number }) {
  const { locale } = useLocale();
  const [state, action, pending] = useActionState(executeExpense, null);
  return (
    <form action={action}>
      <input type="hidden" name="executor" value={executor} />
      <input type="hidden" name="expenseId" value={expenseId} />
      <button disabled={pending} className="btn btn-sm">
        {pending ? <><Gira /> {pick(locale, "Pagando…", "Paying…")}</> : pick(locale, "Pagar", "Pay")}
      </button>
      <Result state={state} />
    </form>
  );
}

/** La institución sube el acta de recepción (solo su huella) para liberar la retención. */
export function DeliveryForm({ executor, expenseId, retained }: { executor: string; expenseId: number; retained: number }) {
  const { locale } = useLocale();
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
    setSource(pick(locale, "acta de ejemplo", "sample receipt"));
  }

  return (
    <form action={action} className="mt-3 w-full rounded-2xl border-[1.5px] border-dashed border-edge bg-mist/60 p-3.5">
      <input type="hidden" name="executor" value={executor} />
      <input type="hidden" name="expenseId" value={expenseId} />
      <input type="hidden" name="deliveryHash" value={hash} />
      <p
        className="lab !mb-2"
        title={pick(locale, "Solo se registra la huella del documento.", "Only the document's fingerprint is recorded.")}
      >
        {pick(locale, `Acta de recepción · libera ${crcShort(retained)}`, `Delivery receipt · releases ${crcShort(retained)}`)}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <label className="btn btn-sec btn-sm cursor-pointer">
          {pick(locale, "Subir acta", "Upload receipt")}
          <input type="file" accept=".pdf,image/*" onChange={(e) => onFile(e.target.files?.[0])} className="sr-only" />
        </label>
        <button type="button" onClick={sample} className="btn btn-sec btn-sm">
          {pick(locale, "Usar ejemplo", "Use sample")}
        </button>
        <button disabled={pending || !hash} className="btn btn-sm">
          {pending
            ? <><span className="gira" aria-hidden /> {pick(locale, "Firmando…", "Signing…")}</>
            : pick(locale, "Firmar acta", "Sign receipt")}
        </button>
      </div>
      {hash && <p className="mt-2 break-all font-mono text-xs text-muted">{hash} <span className="font-sans">· {source}</span></p>}
      <Result state={state} />
    </form>
  );
}

/** El fiscalizador deja la retención en la partida cuando la entrega falló. */
export function WithholdForm({ expenseId }: { expenseId: number }) {
  const { locale } = useLocale();
  const [state, action, pending] = useActionState(withholdRetention, null);
  return (
    <form
      action={action}
      className="mt-2 flex flex-wrap items-start gap-2"
      onSubmit={(e) => {
        const msg = pick(
          locale,
          `¿No liberar la retención del gasto #${expenseId}? Vuelve a la partida y no se puede deshacer.`,
          `Withhold retention for expense #${expenseId}? It returns to the budget line and cannot be undone.`,
        );
        if (!window.confirm(msg)) e.preventDefault();
      }}
    >
      <input type="hidden" name="expenseId" value={expenseId} />
      <input
        name="reason"
        placeholder={pick(locale, "Motivo: obra incompleta, no se entregó…", "Reason: incomplete work, not delivered…")}
        className={`${input} max-w-sm flex-1`}
      />
      <button disabled={pending} className="btn btn-rojo">
        {pending ? pick(locale, "Enviando…", "Submitting…") : pick(locale, "No liberar retención", "Withhold retention")}
      </button>
      <div className="w-full"><Result state={state} /></div>
    </form>
  );
}
