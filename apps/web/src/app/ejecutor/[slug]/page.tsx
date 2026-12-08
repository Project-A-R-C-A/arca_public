import { notFound } from "next/navigation";
import { Suspense } from "react";

import { DeliveryForm, ExecuteForm, RequestForm } from "@/components/action-forms";
import { Card, LineBar, Loading, RiskBadge, StatusBadge } from "@/components/ui";
import { EXECUTORS, liveChainState, isExecutor } from "@/lib/chain";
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
    <div className="space-y-8">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand">Institución ejecutora</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-ink">{actor?.name}</h1>
        <p className="mt-2 max-w-3xl text-muted">
          {slug === "muni"
            ? "Gobierno local que ejecuta un presupuesto público asignado por la Autoridad Presupuestaria."
            : "ONG que ejecuta un fondo de cooperación internacional. Es el mismo protocolo para otro tipo de cliente."}{" "}
          Solo puede pagar a proveedores registrados, contra sus partidas y dentro del período.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-2">
          {budgets.map((b) => (
            <Card key={b.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-muted">Presupuesto #{b.id} · vence {fmtDate(b.expiresAt)}</p>
                  <p className="font-medium text-ink">{b.name}</p>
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
          <h2 className="font-semibold text-ink">Nueva solicitud de pago</h2>
          <p className="mb-4 text-sm text-muted">
            Probá el control preventivo: un monto mayor al disponible, una partida inexistente o la misma factura dos veces.
          </p>
          {executable.length === 0 ? (
            <p className="text-sm text-muted">No hay presupuestos aprobados para ejecutar. Un borrador necesita la aprobación del fiscalizador.</p>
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
        <h2 className="font-semibold text-ink">Mis solicitudes</h2>
        <p className="text-sm text-muted">
          Al pagar, el contrato entrega el 90 % y retiene el 10 %. La retención se libera cuando firmás el acta de recepción.
        </p>
        <ul className="mt-3 divide-y divide-line">
          {mine.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="text-sm text-ink">#{e.id} · {e.description}</p>
                <p className="text-xs text-muted">{s.actors[e.supplier]?.name} · {e.lineCode} · {fmtDate(e.requestedAt)}</p>
                {e.note && <p className="mt-1 text-xs text-muted">Fiscalizador: «{e.note}»</p>}
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm tabular-nums">{crcShort(e.amount)}</span>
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
    <Suspense fallback={<Loading />}>
      <Executor params={props.params} />
    </Suspense>
  );
}
