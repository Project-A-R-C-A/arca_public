import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ActorName, Card, LineBar, Loading, RiskBadge, Stat, StatusBadge, TxLink } from "@/components/ui";
import { liveChainState } from "@/lib/chain";
import { EVENT_LABEL, addrUrl, crcShort, fmtDate } from "@/lib/format";
import type { ChainEvent, ChainState } from "@/lib/types";

function describe(e: ChainEvent, s: ChainState): string {
  const d = e.data;
  const who = (a: unknown) => s.actors[String(a)]?.name ?? String(a);
  switch (e.kind) {
    case "budget_created":
      return `${crcShort(Number(d.total) / 1e7)} para ${who(d.institution ?? d.party)}`;
    case "budget_approved":
      return `${crcShort(Number(d.total) / 1e7)} en unidades presupuestarias emitidas`;
    case "budget_modified":
      return `${crcShort(Number(d.amount) / 1e7)} de ${d.from_line} a ${d.to_line}`;
    case "budget_closed":
      return `${crcShort(Number(d.burned) / 1e7)} sin ejecutar quemados`;
    case "expense_requested":
      return `#${e.ref} · ${crcShort(Number(d.amount) / 1e7)} a ${who(d.supplier)} · ${d.line_code}`;
    case "expense_reviewed":
      return `#${e.ref} ${d.approved ? "aprobado" : "rechazado"} · riesgo ${d.risk_score}/100${d.note ? ` · «${d.note}»` : ""}`;
    case "expense_executed":
      return `#${e.ref} · ${crcShort(Number(d.amount) / 1e7)} pagados a ${who(d.supplier ?? d.party)}${
        Number(d.retained) > 0 ? ` · ${crcShort(Number(d.retained) / 1e7)} retenidos hasta el acta` : ""
      }`;
    case "delivery_confirmed":
      return `#${e.ref} · entrega recibida · ${crcShort(Number(d.amount) / 1e7)} de retención liberados a ${who(d.party)}`;
    case "retention_withheld":
      return `#${e.ref} · ${crcShort(Number(d.amount) / 1e7)} vuelven a la partida · «${d.reason}»`;
    default:
      return "";
  }
}

async function BudgetDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await liveChainState();
  const b = s.budgets.find((x) => x.id === Number(id));
  if (!b) notFound();

  const expenses = s.expenses.filter((e) => e.budgetId === b.id);
  const expenseIds = new Set(expenses.map((e) => String(e.id)));
  const timeline = s.events.filter((e) =>
    e.kind.startsWith("budget_") ? e.ref === String(b.id) : (e.kind.startsWith("expense_") || e.kind === "delivery_confirmed" || e.kind === "retention_withheld") &&
          expenseIds.has(e.ref),
  );
  const spent = b.lines.reduce((a, l) => a + l.spent, 0);
  const committed = b.lines.reduce((a, l) => a + l.committed, 0);

  return (
    <div className="space-y-8">
      <div>
        <Link href="/explorar" className="text-sm text-muted hover:text-brand">← Explorador</Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-semibold tracking-tight text-ink">{b.name}</h1>
          <StatusBadge status={b.status} />
        </div>
        <p className="mt-1 text-muted">
          Presupuesto #{b.id} · Ejecuta <ActorName actor={s.actors[b.institution]} address={b.institution} /> · Asignado por{" "}
          {s.actors[b.createdBy]?.name} · Vence {fmtDate(b.expiresAt)}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Stat label="Total" value={crcShort(b.total)} />
        <Stat label="Pagado" value={crcShort(spent)} />
        <Stat label="Reservado" value={crcShort(committed)} hint="solicitudes pendientes o aprobadas" />
        <Stat label="Disponible" value={crcShort(b.total - spent - committed)} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <h2 className="font-semibold text-ink">Partidas</h2>
          <div className="mt-4 space-y-5">
            {b.lines.map((l) => <LineBar key={l.code} line={l} />)}
          </div>
          <p className="mt-6 text-xs text-muted">
            Mover saldo entre partidas requiere una modificación firmada por el fiscalizador.{" "}
            <a className="text-brand hover:underline" href={addrUrl(s.contractId)} target="_blank" rel="noreferrer">Ver el contrato ↗</a>
          </p>
        </Card>

        <Card className="lg:col-span-3">
          <h2 className="font-semibold text-ink">Línea de tiempo verificable</h2>
          {timeline.length === 0 ? (
            <p className="mt-4 text-sm text-muted">
              {s.eventSource === "db"
                ? "Todavía no hay eventos indexados para este presupuesto."
                : "El RPC público guarda los eventos unos 7 días y no hay base de datos configurada. El estado del presupuesto se sigue leyendo del contrato."}
            </p>
          ) : (
            <ol className="mt-4 space-y-4 border-l border-line pl-5">
              {timeline.map((e) => (
                <li key={e.id} className="relative">
                  <span className="absolute -left-[26px] top-1.5 size-2.5 rounded-full bg-brand ring-4 ring-white" />
                  <p className="text-sm font-medium text-ink">{EVENT_LABEL[e.kind] ?? e.kind}</p>
                  <p className="text-sm text-muted">{describe(e, s)}</p>
                  <p className="mt-0.5 flex gap-3 text-xs text-muted">
                    <span>{fmtDate(e.closedAt)} · ledger {e.ledger}</span>
                    <TxLink hash={e.txHash} label="tx" />
                  </p>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>

      <Card>
        <h2 className="font-semibold text-ink">Gastos de este presupuesto</h2>
        <ul className="mt-3 divide-y divide-line">
          {expenses.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="text-sm text-ink">#{e.id} · {e.description}</p>
                <p className="text-xs text-muted">
                  {s.actors[e.supplier]?.name} · {e.lineCode} · factura {e.invoiceHash.slice(0, 12)}…
                </p>
                {e.note && <p className="mt-1 text-xs text-muted">Nota del fiscalizador: «{e.note}»</p>}
              </div>
              <div className="flex items-center gap-3">
                <span className="tabular-nums text-sm">{crcShort(e.amount)}</span>
                {e.status !== "Requested" && <RiskBadge score={e.riskScore} />}
                <StatusBadge status={e.status} />
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

export default function BudgetPage(props: PageProps<"/explorar/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <BudgetDetail params={props.params} />
    </Suspense>
  );
}
