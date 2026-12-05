import Link from "next/link";
import { Suspense } from "react";

import { ReviewForm, WithholdForm } from "@/components/action-forms";
import { FiscalTabs } from "@/components/fiscal-tabs";
import { ActorName, Card, Loading, PageHeader, RiskBadge, StatusBadge } from "@/components/ui";
import { liveChainState } from "@/lib/chain";
import { crcShort, fmtDate } from "@/lib/format";
import { scoreExpense } from "@/lib/risk";

async function Queue() {
  const s = await liveChainState();
  const institutionOf = (budgetId: number) => s.budgets.find((b) => b.id === budgetId)?.institution ?? "";
  const pending = s.expenses.filter((e) => e.status === "Requested");
  const scored = await Promise.all(
    pending.map(async (e) => ({
      expense: e,
      risk: await scoreExpense({
        expense: e,
        supplierName: s.actors[e.supplier]?.name ?? "el proveedor",
        context: s.expenses.filter((x) => institutionOf(x.budgetId) === institutionOf(e.budgetId)),
      }),
    })),
  );
  scored.sort((a, b) => b.risk.score - a.risk.score);
  const retained = s.expenses.filter((e) => e.status === "Executed").sort((a, b) => a.updatedAt - b.updatedAt);
  const reviewed = s.expenses.filter((e) => e.status !== "Requested").sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <div className="space-y-10">
      <section>
        <h2 className="text-lg font-semibold text-ink">Pendientes de revisión ({scored.length})</h2>
        {scored.length === 0 && <p className="mt-2 text-muted">No hay solicitudes pendientes.</p>}
        <div className="mt-4 space-y-4">
          {scored.map(({ expense: e, risk }) => (
            <Card key={e.id} className={risk.score >= 70 ? "border-rose-300" : ""}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-muted">
                    Solicitud #{e.id} · {fmtDate(e.requestedAt)} ·{" "}
                    <Link className="hover:text-brand" href={`/explorar/${e.budgetId}`}>presupuesto #{e.budgetId}</Link>
                  </p>
                  <p className="mt-1 text-lg font-medium text-ink">{e.description}</p>
                  <p className="text-sm text-muted">
                    {s.actors[institutionOf(e.budgetId)]?.name} → <ActorName actor={s.actors[e.supplier]} address={e.supplier} /> · {e.lineCode}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-semibold tabular-nums text-ink">{crcShort(e.amount)}</p>
                  <RiskBadge score={risk.score} />
                </div>
              </div>
              <div className="mt-4 rounded-lg bg-paper p-3 text-sm">
                <p className="font-medium text-ink">Análisis de riesgo</p>
                <p className="mt-1 text-muted">{risk.explanation}</p>
                {risk.signals.length > 0 && (
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {risk.signals.map((sig) => (
                      <li key={sig.type} className="rounded-md bg-white px-2 py-0.5 text-xs text-ink ring-1 ring-line">
                        {sig.type.replace("_", " ")} +{sig.weight}
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-2 text-xs text-muted">
                  Acción sugerida: {risk.recommendedAction} · Fuente: {risk.source === "motor-ia" ? "motor de IA" : "reglas base"}
                </p>
              </div>
              <ReviewForm expenseId={e.id} score={risk.score} />
            </Card>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-ink">Retenciones pendientes de acta ({retained.length})</h2>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          Gastos pagados al 90 %. El 10 % queda en el contrato hasta que la institución firme el acta de recepción. Si la entrega
          falló, el fiscalizador puede no liberarlo: vuelve a la partida y el motivo queda público.
        </p>
        {retained.length === 0 && <p className="mt-2 text-muted">No hay retenciones pendientes.</p>}
        <div className="mt-4 space-y-3">
          {retained.map((e) => (
            <Card key={e.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm text-ink">#{e.id} · {e.description}</p>
                  <p className="text-xs text-muted">
                    {s.actors[institutionOf(e.budgetId)]?.name} → {s.actors[e.supplier]?.name} · pagado {fmtDate(e.updatedAt)}
                  </p>
                </div>
                <p className="text-sm tabular-nums text-ink">Retenido {crcShort(e.retained)} de {crcShort(e.amount)}</p>
              </div>
              <WithholdForm expenseId={e.id} />
            </Card>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-ink">Decisiones registradas en Stellar</h2>
        <Card className="mt-4">
          <ul className="divide-y divide-line">
            {reviewed.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <p className="text-ink">#{e.id} · {e.description} · {crcShort(e.amount)}</p>
                  {e.note && <p className="text-xs text-muted">«{e.note}»</p>}
                </div>
                <div className="flex items-center gap-2">
                  <RiskBadge score={e.riskScore} />
                  <StatusBadge status={e.status} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </section>
    </div>
  );
}

export default function FiscalizadorPage() {
  return (
    <>
      <PageHeader eyebrow="Órgano fiscalizador" title="Revisión preventiva de gastos">
        Cada solicitud llega con su puntaje de riesgo. La decisión la toma una persona y queda firmada en Stellar. Un riesgo alto solo
        se aprueba con justificación.
      </PageHeader>
      <FiscalTabs active="gastos" />
      <Suspense fallback={<Loading label="Leyendo solicitudes y calculando riesgo…" />}>
        <Queue />
      </Suspense>
    </>
  );
}
