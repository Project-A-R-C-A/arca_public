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
import { useLocale } from "@/components/i18n-provider";
import { crcShort } from "@/lib/format";
import { pick } from "@/lib/i18n";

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
  pendingLabel,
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
  const { locale } = useLocale();
  const [state, run, pending] = useActionState(action, null);
  const resolvedPending = pendingLabel ?? pick(locale, "Enviando a Stellar…", "Sending to Stellar…");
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
        {pending ? resolvedPending : children}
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
  const { locale } = useLocale();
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
          <label className={label} htmlFor="name">{pick(locale, "Nombre del presupuesto", "Budget name")}</label>
          <input
            id="name"
            name="name"
            className={input}
            placeholder={pick(locale, "Acueducto rural 2027", "Rural waterworks 2027")}
            required
          />
        </div>
        <div>
          <label className={label} htmlFor="institution">{pick(locale, "Institución que lo ejecuta", "Executing institution")}</label>
          <select id="institution" name="institution" className={input}>
            {institutions.map((i) => (
              <option key={i.address} value={i.address}>{i.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={label} htmlFor="total">{pick(locale, "Total (colones)", "Total (CRC)")}</label>
          <input id="total" name="total" inputMode="numeric" className={input} placeholder="50000000" value={total} onChange={(e) => setTotal(e.target.value)} required />
        </div>
        <div>
          <label className={label} htmlFor="fiscalYear">{pick(locale, "Año fiscal", "Fiscal year")}</label>
          <input id="fiscalYear" name="fiscalYear" type="number" className={input} defaultValue={defaultYear} required />
        </div>
        <div>
          <label className={label} htmlFor="expiresAt">{pick(locale, "Vence el", "Expires on")}</label>
          <input id="expiresAt" name="expiresAt" type="date" className={input} defaultValue={`${defaultYear}-12-31`} required />
        </div>
      </div>

      <fieldset className="rounded-lg border border-line p-3">
        <legend className="px-1 text-sm font-medium text-ink">{pick(locale, "Partidas", "Budget lines")}</legend>
        <div className="space-y-2">
          {rows.map((r) => (
            <div key={r.key} className="grid grid-cols-[1fr_9rem_auto] gap-2">
              <input
                name="lineCode"
                aria-label={pick(locale, "Código y nombre de la partida", "Budget line code and name")}
                className={input}
                placeholder={pick(locale, "5.02.07 Obras urbanísticas", "5.02.07 Urban infrastructure")}
                value={r.code}
                onChange={(e) => update(r.key, { code: e.target.value })}
              />
              <input
                name="lineAmount"
                aria-label={pick(locale, "Monto de la partida", "Budget line amount")}
                inputMode="numeric"
                className={input}
                placeholder="30000000"
                value={r.amount}
                onChange={(e) => update(r.key, { amount: e.target.value })}
              />
              <button
                type="button"
                aria-label={pick(locale, "Quitar partida", "Remove budget line")}
                disabled={rows.length === 1}
                onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}
                className="rounded-lg px-2 text-muted hover:text-rose-700 disabled:opacity-30"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
          <button type="button" onClick={() => setRows((rs) => [...rs, { key: Date.now(), code: "", amount: "" }])} className={ghost}>
            {pick(locale, "+ Agregar partida", "+ Add budget line")}
          </button>
          <span className={`tabular-nums ${over ? "font-medium text-rose-700" : "text-muted"}`}>
            {pick(
              locale,
              `Asignado ${crcShort(allocated)} de ${crcShort(toNumber(total))}`,
              `Allocated ${crcShort(allocated)} of ${crcShort(toNumber(total))}`,
            )}
            {over && pick(locale, " · se pasa del total", " · exceeds total")}
          </span>
        </div>
      </fieldset>

      <button disabled={pending || over} className={primary}>
        {pending
          ? pick(locale, "Firmando y enviando a Stellar…", "Signing and sending to Stellar…")
          : pick(locale, "Crear presupuesto", "Create budget")}
      </button>
      <Result state={state} />
    </form>
  );
}

export function DepositForm() {
  const { locale } = useLocale();
  const [state, action, pending] = useActionState(depositTreasury, null);
  return (
    <form action={action} className="space-y-3">
      <div className="flex gap-2">
        <input
          name="amount"
          inputMode="numeric"
          aria-label={pick(locale, "Monto a depositar", "Amount to deposit")}
          placeholder="50000000"
          className={input}
          required
        />
        <button disabled={pending} className={`${primary} shrink-0`}>
          {pending ? pick(locale, "Depositando…", "Depositing…") : pick(locale, "Depositar", "Deposit")}
        </button>
      </div>
      <Result state={state} />
    </form>
  );
}

// ───────────── Fiscalizador: presupuestos ─────────────

export function ApproveBudgetButton({ budgetId }: { budgetId: number }) {
  const { locale } = useLocale();
  return (
    <ActionButton action={approveBudget} fields={{ budgetId }} className={primary}>
      {pick(locale, "Aprobar presupuesto", "Approve budget")}
    </ActionButton>
  );
}

export function CloseBudgetButton({ budgetId }: { budgetId: number }) {
  const { locale } = useLocale();
  return (
    <ActionButton
      action={closeBudget}
      fields={{ budgetId }}
      className={danger}
      confirm={pick(
        locale,
        `¿Cerrar el presupuesto #${budgetId}? Lo no ejecutado se da por perdido y ya no se podrá gastar.`,
        `Close budget #${budgetId}? Unspent funds are burned and can no longer be spent.`,
      )}
    >
      {pick(locale, "Cerrar período", "Close period")}
    </ActionButton>
  );
}

export function ModifyBudgetForm({ budgetId, lines }: { budgetId: number; lines: { code: string; available: number }[] }) {
  const { locale } = useLocale();
  const [state, action, pending] = useActionState(modifyBudget, null);
  if (lines.length < 2) {
    return (
      <p className="text-sm text-muted">
        {pick(locale, "Hace falta más de una partida para mover fondos.", "More than one budget line is needed to transfer funds.")}
      </p>
    );
  }
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="budgetId" value={budgetId} />
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_9rem_auto]">
        <select name="fromCode" aria-label={pick(locale, "Partida de origen", "Source budget line")} className={input} defaultValue={lines[0].code}>
          {lines.map((l) => (
            <option key={l.code} value={l.code}>
              {pick(locale, `De: ${l.code} (${crcShort(l.available)} libres)`, `From: ${l.code} (${crcShort(l.available)} available)`)}
            </option>
          ))}
        </select>
        <select name="toCode" aria-label={pick(locale, "Partida de destino", "Destination budget line")} className={input} defaultValue={lines[1].code}>
          {lines.map((l) => (
            <option key={l.code} value={l.code}>
              {pick(locale, `A: ${l.code}`, `To: ${l.code}`)}
            </option>
          ))}
        </select>
        <input name="amount" inputMode="numeric" aria-label={pick(locale, "Monto a mover", "Amount to transfer")} placeholder="5000000" className={input} required />
        <button disabled={pending} className={ghost}>
          {pending ? pick(locale, "Moviendo…", "Transferring…") : pick(locale, "Mover", "Transfer")}
        </button>
      </div>
      <Result state={state} />
    </form>
  );
}

// ───────────── Fiscalizador: actores ─────────────

export function RegisterActorForm() {
  const { locale } = useLocale();
  const [state, action, pending] = useActionState(registerActor, null);
  const [role, setRole] = useState("Supplier");
  const [generate, setGenerate] = useState(true);
  const canGenerate = role === "Supplier";
  const useGenerated = canGenerate && generate;

  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="role">{pick(locale, "Rol", "Role")}</label>
          <select id="role" name="role" className={input} value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="Supplier">{pick(locale, "Proveedor", "Supplier")}</option>
            <option value="Institution">{pick(locale, "Institución ejecutora", "Executing institution")}</option>
            <option value="Authority">{pick(locale, "Financiador (autoridad presupuestaria o donante)", "Funder (budget authority or donor)")}</option>
          </select>
        </div>
        <div>
          <label className={label} htmlFor="legalId">{pick(locale, "Cédula jurídica", "Legal ID")}</label>
          <input id="legalId" name="legalId" className={input} placeholder="3-101-000009" required />
        </div>
        <div className="sm:col-span-2">
          <label className={label} htmlFor="actorName">{pick(locale, "Nombre", "Name")}</label>
          <input id="actorName" name="name" className={input} placeholder="Ferretería El Puente S.A." required />
        </div>
      </div>
      {canGenerate && (
        <label className="flex items-start gap-2 text-sm text-ink">
          <input type="checkbox" name="generate" checked={generate} onChange={(e) => setGenerate(e.target.checked)} className="mt-0.5" />
          <span>
            {pick(locale, "Crear una cuenta de prueba en Testnet", "Create a Testnet account")}
            <span className="block text-xs text-muted">
              {pick(
                locale,
                "La fondea Friendbot y le abre la trustline del CRC para que pueda cobrar.",
                "Funded via Friendbot with the CRC trustline opened so it can receive payments.",
              )}
            </span>
          </span>
        </label>
      )}
      {!useGenerated && (
        <div>
          <label className={label} htmlFor="address">{pick(locale, "Cuenta de Stellar", "Stellar account")}</label>
          <input id="address" name="address" className={`${input} font-mono`} placeholder="G…" required />
          {role === "Supplier" && (
            <p className="mt-1 text-xs text-muted">
              {pick(
                locale,
                "Para cobrar, la cuenta necesita una trustline al CRC de prueba.",
                "To receive payments, the account needs a trustline to test CRC.",
              )}
            </p>
          )}
        </div>
      )}
      <button disabled={pending} className={primary}>
        {pending
          ? useGenerated
            ? pick(locale, "Creando cuenta y registrando…", "Creating account and registering…")
            : pick(locale, "Registrando…", "Registering…")
          : pick(locale, "Registrar actor", "Register actor")}
      </button>
      <Result state={state} />
    </form>
  );
}

export function RevokeActorButton({ address, name }: { address: string; name: string }) {
  const { locale } = useLocale();
  return (
    <ActionButton
      action={revokeActor}
      fields={{ address }}
      className={danger}
      pendingLabel={pick(locale, "Inhabilitando…", "Revoking…")}
      confirm={pick(
        locale,
        `¿Inhabilitar a ${name}? No va a poder recibir ni solicitar pagos.`,
        `Revoke ${name}? They will no longer be able to receive or request payments.`,
      )}
    >
      {pick(locale, "Inhabilitar", "Revoke")}
    </ActionButton>
  );
}
