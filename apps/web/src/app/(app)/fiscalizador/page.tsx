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
    <div className="entra flex flex-col gap-8">
      <section>
        <h2 className="flex items-center gap-2 text-[15px] font-bold text-ink">Por revisar <span className="rounded-full bg-mist px-2 py-0.5 text-xs">{scored.length}</span></h2>
        {scored.length === 0 && <p className="mt-2 text-muted">Nada pendiente.</p>}
        <div className="mt-3 space-y-3">
          {scored.map(({ expense: e, risk }) => (
            <Card key={e.id} className={risk.score >= 70 ? "border-rose-300" : ""}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-muted">
                    {fmtDate(e.requestedAt)} · <Link className="hover:text-brand" href={`/explorar/${e.budgetId}`}>presupuesto #{e.budgetId}</Link>
                  </p>
                  <p className="mt-1 text-[17px] font-bold text-ink">{e.description}</p>
                  <p className="text-sm text-muted">
                    {s.actors[institutionOf(e.budgetId)]?.name} → <ActorName actor={s.actors[e.supplier]} address={e.supplier} /> · {e.lineCode}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-extrabold tracking-[-0.02em] tabular-nums text-ink">{crcShort(e.amount)}</p>
                  <RiskBadge score={risk.score} />
                </div>
              </div>
              <div className="mt-4 rounded-xl bg-paper p-3 text-sm">
                <p className="text-muted">{risk.explanation}</p>
                {risk.signals.length > 0 && (
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {risk.signals.map((sig) => (
                      <li key={sig.type} className="rounded-md bg-white px-2 py-0.5 text-xs text-ink ring-1 ring-line">
                        {sig.type.replace("_", " ")} +{sig.weight}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <ReviewForm expenseId={e.id} score={risk.score} />
            </Card>
          ))}
        </div>
      </section>

      <section>
        <h2 className="flex items-center gap-2 text-[15px] font-bold text-ink">Retenciones <span className="rounded-full bg-mist px-2 py-0.5 text-xs">{retained.length}</span></h2>
        {retained.length === 0 && <p className="mt-2 text-muted">Nada retenido.</p>}
        <div className="mt-3 space-y-3">
          {retained.map((e) => (
            <Card key={e.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-ink">{e.description}</p>
                  <p className="text-xs text-muted">
                    {s.actors[institutionOf(e.budgetId)]?.name} → {s.actors[e.supplier]?.name} · {fmtDate(e.updatedAt)}
                  </p>
                </div>
                <p className="text-sm font-bold tabular-nums text-ink">{crcShort(e.retained)} / {crcShort(e.amount)}</p>
              </div>
              <WithholdForm expenseId={e.id} />
            </Card>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-[15px] font-bold text-ink">Decisiones</h2>
        <Card className="mt-3">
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
      <PageHeader eyebrow="Fiscalizador" title="Revisar pagos" />
      <FiscalTabs active="gastos" />
      <Suspense fallback={<Loading cards={1} rows={4} />}>
        <Queue />
      </Suspense>
    </>
  );
}
