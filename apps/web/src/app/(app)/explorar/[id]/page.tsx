import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ActorName, Card, LineBar, Loading, Stat, StatusBadge, TxLink } from "@/components/ui";
import { liveChainState } from "@/lib/chain";
import { EVENT_LABEL, addrUrl, crcShort, fmtDate, publicStatus } from "@/lib/format";
import { pick, type Locale } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";
import type { ChainEvent, ChainState } from "@/lib/types";

const EVENT_LABEL_EN: Record<string, string> = {
  actor_registered: "Actor registered",
  actor_revoked: "Actor revoked",
  budget_created: "Budget created",
  budget_approved: "Budget approved",
  budget_modified: "Budget modification",
  budget_closed: "Budget closed",
  expense_requested: "Contract rules validated",
  expense_reviewed: "Authorization",
  expense_executed: "Payment executed",
  delivery_confirmed: "Delivery receipt",
  retention_withheld: "Retention withheld",
};

function eventLabel(kind: string, locale: Locale): string {
  return locale === "en" ? (EVENT_LABEL_EN[kind] ?? kind) : (EVENT_LABEL[kind] ?? kind);
}

function localizedPublicStatus(status: string, locale: Locale): { label: string; className: string } {
  const base = publicStatus(status);
  if (locale !== "en") return base;
  if (status === "Requested" || status === "Approved") return { ...base, label: "Pending" };
  if (status === "Rejected") return { ...base, label: "Rejected" };
  return { ...base, label: "Paid" };
}

function describe(e: ChainEvent, s: ChainState, locale: Locale): string {
  const d = e.data;
  const who = (a: unknown) => s.actors[String(a)]?.name ?? String(a);
  switch (e.kind) {
    case "budget_created":
      return pick(
        locale,
        `${crcShort(Number(d.total) / 1e7)} para ${who(d.institution ?? d.party)}`,
        `${crcShort(Number(d.total) / 1e7)} for ${who(d.institution ?? d.party)}`,
      );
    case "budget_approved":
      return pick(
        locale,
        `${crcShort(Number(d.total) / 1e7)} en unidades presupuestarias emitidas`,
        `${crcShort(Number(d.total) / 1e7)} in budget units issued`,
      );
    case "budget_modified":
      return pick(
        locale,
        `${crcShort(Number(d.amount) / 1e7)} de ${d.from_line} a ${d.to_line}`,
        `${crcShort(Number(d.amount) / 1e7)} from ${d.from_line} to ${d.to_line}`,
      );
    case "budget_closed":
      return pick(
        locale,
        `${crcShort(Number(d.burned) / 1e7)} sin ejecutar quemados`,
        `${crcShort(Number(d.burned) / 1e7)} unspent burned`,
      );
    case "expense_requested":
      return pick(
        locale,
        `#${e.ref} · ${crcShort(Number(d.amount) / 1e7)} a ${who(d.supplier)} · ${d.line_code}`,
        `#${e.ref} · ${crcShort(Number(d.amount) / 1e7)} to ${who(d.supplier)} · ${d.line_code}`,
      );
    case "expense_reviewed":
      return pick(
        locale,
        `#${e.ref} ${d.approved ? "autorizado" : "rechazado"}`,
        `#${e.ref} ${d.approved ? "approved" : "rejected"}`,
      );
    case "expense_executed":
      return pick(
        locale,
        `#${e.ref} · ${crcShort(Number(d.amount) / 1e7)} pagados a ${who(d.supplier ?? d.party)}${
          Number(d.retained) > 0 ? ` · ${crcShort(Number(d.retained) / 1e7)} retenidos` : ""
        }`,
        `#${e.ref} · ${crcShort(Number(d.amount) / 1e7)} paid to ${who(d.supplier ?? d.party)}${
          Number(d.retained) > 0 ? ` · ${crcShort(Number(d.retained) / 1e7)} retained` : ""
        }`,
      );
    case "delivery_confirmed":
      return pick(
        locale,
        `#${e.ref} · entrega recibida · ${crcShort(Number(d.amount) / 1e7)} liberados a ${who(d.party)}`,
        `#${e.ref} · delivery confirmed · ${crcShort(Number(d.amount) / 1e7)} released to ${who(d.party)}`,
      );
    case "retention_withheld":
      return pick(
        locale,
        `#${e.ref} · ${crcShort(Number(d.amount) / 1e7)} vuelven a la partida · «${d.reason}»`,
        `#${e.ref} · ${crcShort(Number(d.amount) / 1e7)} returned to budget line · "${d.reason}"`,
      );
    default:
      return "";
  }
}

async function BudgetDetail({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, s, locale] = await Promise.all([params, liveChainState(), getLocale()]);
  const b = s.budgets.find((x) => x.id === Number(id));
  if (!b) notFound();

  const expenses = s.expenses.filter((e) => e.budgetId === b.id);
  const expenseIds = new Set(expenses.map((e) => String(e.id)));
  const timeline = s.events.filter((e) =>
    e.kind.startsWith("budget_")
      ? e.ref === String(b.id)
      : (e.kind.startsWith("expense_") || e.kind === "delivery_confirmed" || e.kind === "retention_withheld") && expenseIds.has(e.ref),
  );
  const spent = b.lines.reduce((a, l) => a + l.spent, 0);
  const committed = b.lines.reduce((a, l) => a + l.committed, 0);

  return (
    <div className="entra flex flex-col gap-5">
      <div>
        <Link href="/explorar" className="text-sm text-muted hover:text-brand">
          {pick(locale, "← Explorador", "← Explorer")}
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-[26px] font-extrabold leading-tight tracking-[-0.02em] text-ink sm:text-[28px]">{b.name}</h1>
          <StatusBadge status={b.status} />
        </div>
        <p className="mt-1 text-sm text-muted">
          <ActorName actor={s.actors[b.institution]} address={b.institution} /> · {pick(locale, "Vence", "Expires")} {fmtDate(b.expiresAt)}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label={pick(locale, "Total", "Total")} value={crcShort(b.total)} />
        <Stat label={pick(locale, "Pagado", "Paid")} value={crcShort(spent)} />
        <Stat label={pick(locale, "Reservado", "Committed")} value={crcShort(committed)} />
        <Stat label={pick(locale, "Disponible", "Available")} value={crcShort(b.total - spent - committed)} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <h2 className="text-[15px] font-bold text-ink">{pick(locale, "Partidas", "Budget lines")}</h2>
          <div className="mt-4 space-y-5">
            {b.lines.map((l) => <LineBar key={l.code} line={l} />)}
          </div>
          <p className="mt-6 text-xs text-muted">
            <a className="text-brand hover:underline" href={addrUrl(s.contractId)} target="_blank" rel="noreferrer">
              {pick(locale, "Ver el contrato ↗", "View contract ↗")}
            </a>
          </p>
        </Card>

        <Card className="lg:col-span-3">
          <h2 className="text-[15px] font-bold text-ink">{pick(locale, "Historial", "History")}</h2>
          {timeline.length === 0 ? (
            <p className="mt-4 text-sm text-muted">
              {s.eventSource === "db"
                ? pick(locale, "Sin eventos indexados.", "No indexed events.")
                : pick(locale, "Sin eventos recientes.", "No recent events.")}
            </p>
          ) : (
            <ol className="mt-4 space-y-4 border-l border-line pl-5">
              {timeline.map((e) => (
                <li key={e.id} className="relative">
                  <span className="absolute -left-[26px] top-1.5 size-2.5 rounded-full bg-brand ring-4 ring-white" />
                  <p className="text-sm font-medium text-ink">{eventLabel(e.kind, locale)}</p>
                  <p className="text-sm text-muted">{describe(e, s, locale)}</p>
                  <p className="mt-0.5 flex gap-3 text-xs text-muted">
                    <span>{fmtDate(e.closedAt)}</span>
                    <TxLink hash={e.txHash} label="tx" />
                  </p>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>

      <Card>
        <h2 className="text-[15px] font-bold text-ink">{pick(locale, "Gastos", "Expenses")}</h2>
        <ul className="mt-3 divide-y divide-line">
          {expenses.map((e) => {
            const st = localizedPublicStatus(e.status, locale);
            return (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-semibold text-ink">{e.description}</p>
                  <p className="text-xs text-muted">
                    {s.actors[e.supplier]?.name} · {e.lineCode}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold tabular-nums">{crcShort(e.amount)}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${st.className}`}>
                    {st.label}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}

export default function BudgetPage(props: PageProps<"/explorar/[id]">) {
  return (
    <Suspense fallback={<Loading cards={4} rows={5} />}>
      <BudgetDetail params={props.params} />
    </Suspense>
  );
}
