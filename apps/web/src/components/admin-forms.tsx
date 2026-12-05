"use client";

import { useActionState, useState, type ReactNode } from "react";

import {
  approveBudget,
  closeBudget,
  createBudget,
  depositTreasury,
  modifyBudget,
  registerActor,
  revokeActor,
  type ActionState,
} from "@/app/actions";
import { crcShort } from "@/lib/format";

import { Result, input, label } from "./action-forms";

type Action = (prev: ActionState, form: FormData) => Promise<ActionState>;

const primary =
  "rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-dark disabled:opacity-50";
const ghost =
  "rounded-lg border border-line bg-white px-3 py-1.5 text-sm font-medium text-ink hover:border-brand disabled:opacity-50";
const danger =
  "rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-sm font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50";

/** Un botón que dispara una acción con campos ocultos, con confirmación opcional. */
function ActionButton({
  action,
  fields,
  children,
  pendingLabel = "Enviando a Stellar…",
  confirm,
  className = ghost,
}: {
  action: Action;
  fields: Record<string, string | number>;
  children: ReactNode;
  pendingLabel?: string;
  confirm?: string;
  className?: string;
}) {
  const [state, run, pending] = useActionState(action, null);
  return (
    <form
      action={run}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <button disabled={pending} className={className}>
        {pending ? pendingLabel : children}
      </button>
      <Result state={state} />
    </form>
  );
}

// ───────────── Financiador ─────────────

interface LineRow {
  key: number;
  code: string;
  amount: string;
}

const toNumber = (s: string) => Number(s.replace(/[^\d.]/g, "")) || 0;

export function CreateBudgetForm({
  funder,
  institutions,
  defaultYear,
}: {
  funder: string;
  institutions: { address: string; name: string }[];
  defaultYear: number;
}) {
  const [state, action, pending] = useActionState(createBudget, null);
  const [total, setTotal] = useState("");
  const [rows, setRows] = useState<LineRow[]>([{ key: 0, code: "", amount: "" }]);
  const allocated = rows.reduce((s, r) => s + toNumber(r.amount), 0);
  const over = toNumber(total) > 0 && allocated > toNumber(total);

  const update = (key: number, patch: Partial<LineRow>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="funder" value={funder} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className={label} htmlFor="name">Nombre del presupuesto</label>
          <input id="name" name="name" className={input} placeholder="Acueducto rural 2027" required />
        </div>
        <div>
          <label className={label} htmlFor="institution">Institución que lo ejecuta</label>
          <select id="institution" name="institution" className={input}>
            {institutions.map((i) => (
              <option key={i.address} value={i.address}>{i.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={label} htmlFor="total">Total (colones)</label>
          <input id="total" name="total" inputMode="numeric" className={input} placeholder="50000000" value={total} onChange={(e) => setTotal(e.target.value)} required />
        </div>
        <div>
          <label className={label} htmlFor="fiscalYear">Año fiscal</label>
          <input id="fiscalYear" name="fiscalYear" type="number" className={input} defaultValue={defaultYear} required />
        </div>
        <div>
          <label className={label} htmlFor="expiresAt">Vence el</label>
          <input id="expiresAt" name="expiresAt" type="date" className={input} defaultValue={`${defaultYear}-12-31`} required />
        </div>
      </div>

      <fieldset className="rounded-lg border border-line p-3">
        <legend className="px-1 text-sm font-medium text-ink">Partidas</legend>
        <div className="space-y-2">
          {rows.map((r) => (
            <div key={r.key} className="grid grid-cols-[1fr_9rem_auto] gap-2">
              <input name="lineCode" aria-label="Código y nombre de la partida" className={input} placeholder="5.02.07 Obras urbanísticas" value={r.code} onChange={(e) => update(r.key, { code: e.target.value })} />
              <input name="lineAmount" aria-label="Monto de la partida" inputMode="numeric" className={input} placeholder="30000000" value={r.amount} onChange={(e) => update(r.key, { amount: e.target.value })} />
              <button type="button" aria-label="Quitar partida" disabled={rows.length === 1} onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))} className="rounded-lg px-2 text-muted hover:text-rose-700 disabled:opacity-30">
                ✕
              </button>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
          <button type="button" onClick={() => setRows((rs) => [...rs, { key: Date.now(), code: "", amount: "" }])} className={ghost}>
            + Agregar partida
          </button>
          <span className={`tabular-nums ${over ? "font-medium text-rose-700" : "text-muted"}`}>
            Asignado {crcShort(allocated)} de {crcShort(toNumber(total))}
            {over && " · se pasa del total"}
          </span>
        </div>
      </fieldset>

      <button disabled={pending || over} className={primary}>
        {pending ? "Firmando y enviando a Stellar…" : "Crear presupuesto"}
      </button>
      <Result state={state} />
    </form>
  );
}

export function DepositForm() {
  const [state, action, pending] = useActionState(depositTreasury, null);
  return (
    <form action={action} className="space-y-3">
      <div className="flex gap-2">
        <input name="amount" inputMode="numeric" aria-label="Monto a depositar" placeholder="50000000" className={input} required />
        <button disabled={pending} className={`${primary} shrink-0`}>
          {pending ? "Depositando…" : "Depositar"}
        </button>
      </div>
      <Result state={state} />
    </form>
  );
}

// ───────────── Fiscalizador: presupuestos ─────────────

export function ApproveBudgetButton({ budgetId }: { budgetId: number }) {
  return (
    <ActionButton action={approveBudget} fields={{ budgetId }} className={primary}>
      Aprobar presupuesto
    </ActionButton>
  );
}

export function CloseBudgetButton({ budgetId }: { budgetId: number }) {
  return (
    <ActionButton
      action={closeBudget}
      fields={{ budgetId }}
      className={danger}
      confirm={`¿Cerrar el presupuesto #${budgetId}? Lo no ejecutado se da por perdido y ya no se podrá gastar.`}
    >
      Cerrar período
    </ActionButton>
  );
}

export function ModifyBudgetForm({ budgetId, lines }: { budgetId: number; lines: { code: string; available: number }[] }) {
  const [state, action, pending] = useActionState(modifyBudget, null);
  if (lines.length < 2) return <p className="text-sm text-muted">Hace falta más de una partida para mover fondos.</p>;
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="budgetId" value={budgetId} />
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_9rem_auto]">
        <select name="fromCode" aria-label="Partida de origen" className={input} defaultValue={lines[0].code}>
          {lines.map((l) => (
            <option key={l.code} value={l.code}>De: {l.code} ({crcShort(l.available)} libres)</option>
          ))}
        </select>
        <select name="toCode" aria-label="Partida de destino" className={input} defaultValue={lines[1].code}>
          {lines.map((l) => (
            <option key={l.code} value={l.code}>A: {l.code}</option>
          ))}
        </select>
        <input name="amount" inputMode="numeric" aria-label="Monto a mover" placeholder="5000000" className={input} required />
        <button disabled={pending} className={ghost}>
          {pending ? "Moviendo…" : "Mover"}
        </button>
      </div>
      <Result state={state} />
    </form>
  );
}

// ───────────── Fiscalizador: actores ─────────────

export function RegisterActorForm() {
  const [state, action, pending] = useActionState(registerActor, null);
  const [role, setRole] = useState("Supplier");
  const [generate, setGenerate] = useState(true);
  const canGenerate = role === "Supplier";
  const useGenerated = canGenerate && generate;

  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="role">Rol</label>
          <select id="role" name="role" className={input} value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="Supplier">Proveedor</option>
            <option value="Institution">Institución ejecutora</option>
            <option value="Authority">Financiador (autoridad presupuestaria o donante)</option>
          </select>
        </div>
        <div>
          <label className={label} htmlFor="legalId">Cédula jurídica</label>
          <input id="legalId" name="legalId" className={input} placeholder="3-101-000009" required />
        </div>
        <div className="sm:col-span-2">
          <label className={label} htmlFor="actorName">Nombre</label>
          <input id="actorName" name="name" className={input} placeholder="Ferretería El Puente S.A." required />
        </div>
      </div>
      {canGenerate && (
        <label className="flex items-start gap-2 text-sm text-ink">
          <input type="checkbox" name="generate" checked={generate} onChange={(e) => setGenerate(e.target.checked)} className="mt-0.5" />
          <span>
            Crear una cuenta de prueba en Testnet
            <span className="block text-xs text-muted">La fondea Friendbot y le abre la trustline del CRC para que pueda cobrar.</span>
          </span>
        </label>
      )}
      {!useGenerated && (
        <div>
          <label className={label} htmlFor="address">Cuenta de Stellar</label>
          <input id="address" name="address" className={`${input} font-mono`} placeholder="G…" required />
          {role === "Supplier" && <p className="mt-1 text-xs text-muted">Para cobrar, la cuenta necesita una trustline al CRC de prueba.</p>}
        </div>
      )}
      <button disabled={pending} className={primary}>
        {pending ? (useGenerated ? "Creando cuenta y registrando…" : "Registrando…") : "Registrar actor"}
      </button>
      <Result state={state} />
    </form>
  );
}

export function RevokeActorButton({ address, name }: { address: string; name: string }) {
  return (
    <ActionButton
      action={revokeActor}
      fields={{ address }}
      className={danger}
      pendingLabel="Inhabilitando…"
      confirm={`¿Inhabilitar a ${name}? No va a poder recibir ni solicitar pagos.`}
    >
      Inhabilitar
    </ActionButton>
  );
}
