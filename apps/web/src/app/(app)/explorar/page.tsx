import Link from "next/link";
import { Suspense } from "react";

import { ActorName, Card, Loading, PageHeader, RiskBadge, StatusBadge } from "@/components/ui";
import { getChainState } from "@/lib/chain";
import { crcShort, fmtDate, pct } from "@/lib/format";

async function Explorer() {
  const s = await getChainState();
  const payments = [...s.expenses].sort((a, b) => b.id - a.id);
  return (
    <div className="entra flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-2">
        {s.budgets.map((b) => {
          const spent = b.lines.reduce((a, l) => a + l.spent, 0);
          return (
            <Link key={b.id} href={`/explorar/${b.id}`} className="group">
              <Card className="h-full transition group-hover:border-brand">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-bold text-ink">{b.name}</p>
                    <p className="text-sm text-muted">{s.actors[b.institution]?.name}</p>
                  </div>
                  <StatusBadge status={b.status} />
                </div>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-zinc-100">
                  <div className="h-full bg-brand" style={{ width: `${pct(spent, b.total)}%` }} />
                </div>
                <p className="mt-2 flex justify-between text-sm tabular-nums text-muted">
                  <span>{crcShort(spent)} / {crcShort(b.total)}</span>
                  <b className="text-ink">{pct(spent, b.total)} %</b>
                </p>
              </Card>
            </Link>
          );
        })}
      </div>

      <section>
        <h2 className="mb-3 text-[15px] font-bold text-ink">Pagos</h2>
        <div className="tabla-caja">
          <table className="tabla">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Objeto</th>
                <th>Institución</th>
                <th>Proveedor</th>
                <th className="num">Monto</th>
                <th>Riesgo</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((e) => {
                const inst = s.budgets.find((b) => b.id === e.budgetId)?.institution ?? "";
                return (
                  <tr key={e.id}>
                    <td>{fmtDate(e.requestedAt)}</td>
                    <td className="ancha"><b>{e.description}</b></td>
                    <td>{s.actors[inst]?.name}</td>
                    <td><ActorName actor={s.actors[e.supplier]} address={e.supplier} /></td>
                    <td className="num"><b>{crcShort(e.amount)}</b></td>
                    <td>{e.status === "Requested" ? <span className="text-muted">—</span> : <RiskBadge score={e.riskScore} />}</td>
                    <td><StatusBadge status={e.status} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default function ExplorarPage() {
  return (
    <>
      <PageHeader eyebrow="Público" title="Explorador" />
      <Suspense fallback={<Loading cards={2} />}>
        <Explorer />
      </Suspense>
    </>
  );
}
