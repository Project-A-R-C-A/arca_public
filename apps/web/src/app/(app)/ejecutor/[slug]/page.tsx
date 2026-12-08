import { notFound } from "next/navigation";
import { Suspense } from "react";

import { DeliveryForm, ExecuteForm, RequestForm } from "@/components/action-forms";
import { Card, LineBar, Loading, RiskBadge, StatusBadge } from "@/components/ui";
import { EXECUTORS, isExecutor, liveChainState } from "@/lib/chain";
import { crcShort, fmtDate } from "@/lib/format";

export function generateStaticParams() {
  return Object.keys(EXECUTORS).map((slug) => ({ slug }));
}

async function Executor({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isExecutor(slug)) notFound();
  const s = await liveChainState();
  const me = EXECUTORS[slug].address;
  const actor = s.actors[me];
  const budgets = s.budgets.filter((b) => b.institution === me);
  const mine = s.expenses.filter((e) => budgets.some((b) => b.id === e.budgetId)).sort((a, b) => b.id - a.id);
  const executable = budgets.filter((b) => b.status === "Approved");
  const suppliers = Object.values(s.actors)
    .filter((a) => a.role === "Supplier" && a.active)
    .map((a) => ({ address: a.address, name: a.name }));

  return (
    <div className="entra flex flex-col gap-5">
      <header>
        <p className="text-xs font-extrabold uppercase tracking-[0.06em] text-muted">{slug === "muni" ? "Gobierno local" : "ONG"}</p>
        <h1 className="mt-1 text-[26px] font-extrabold leading-tight tracking-[-0.02em] text-ink sm:text-[28px]">{actor?.name}</h1>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-2">
          {budgets.map((b) => (
            <Card key={b.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-bold text-ink">{b.name}</p>
                  <p className="text-xs text-muted">Vence {fmtDate(b.expiresAt)}</p>
                </div>
                <StatusBadge status={b.status} />
              </div>
              <div className="mt-4 space-y-4">
                {b.lines.map((l) => <LineBar key={l.code} line={l} />)}
              </div>
            </Card>
          ))}
        </div>

        <Card className="lg:col-span-3">
          <h2 className="mb-4 text-[15px] font-bold text-ink">Pedir un pago</h2>
          {executable.length === 0 ? (
            <p className="text-sm text-muted">Sin presupuestos aprobados.</p>
          ) : (
            <RequestForm
              executor={slug}
              budgets={executable.map((b) => ({ id: b.id, name: b.name, lines: b.lines.map((l) => ({ code: l.code, available: l.available })) }))}
              suppliers={suppliers}
            />
          )}
        </Card>
      </div>

      <Card>
        <h2 className="text-[15px] font-bold text-ink">Mis solicitudes</h2>
        <p className="text-sm text-muted">Se paga el 90 %; el 10 % se libera con el acta de recepción.</p>
        <ul className="mt-3 divide-y divide-line">
          {mine.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="text-sm font-semibold text-ink">{e.description}</p>
                <p className="text-xs text-muted">{s.actors[e.supplier]?.name} · {fmtDate(e.requestedAt)}</p>
                {e.note && <p className="mt-1 text-xs text-muted">«{e.note}»</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold tabular-nums">{crcShort(e.amount)}</span>
                {e.status !== "Requested" && <RiskBadge score={e.riskScore} />}
                <StatusBadge status={e.status} />
                {e.status === "Approved" && <ExecuteForm executor={slug} expenseId={e.id} />}
              </div>
              {e.status === "Executed" && <DeliveryForm executor={slug} expenseId={e.id} retained={e.retained} />}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

export default function EjecutorPage(props: PageProps<"/ejecutor/[slug]">) {
  return (
    <Suspense fallback={<Loading cards={2} rows={4} />}>
      <Executor params={props.params} />
    </Suspense>
  );
}
