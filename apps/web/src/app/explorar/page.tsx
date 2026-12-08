import Link from "next/link";
import { Suspense } from "react";

import { ActorName, Card, Loading, PageHeader, StatusBadge } from "@/components/ui";
import { liveChainState } from "@/lib/chain";
import { crcShort, fmtDate, pct, publicStatus, txUrl } from "@/lib/format";

async function Explorer() {
  const s = await liveChainState();
  const payments = [...s.expenses].sort((a, b) => b.id - a.id);
  const paidTx = new Map(s.events.filter((e) => e.kind === "expense_executed").map((e) => [e.ref, e.txHash]));
  return (
    <div className="space-y-10">
      <div className="grid gap-4 md:grid-cols-2">
        {s.budgets.map((b) => {
          const spent = b.lines.reduce((a, l) => a + l.spent, 0);
          return (
            <Link key={b.id} href={`/explorar/${b.id}`} className="group">
              <Card className="h-full transition group-hover:border-brand">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-muted">Presupuesto #{b.id} · {b.fiscalYear}</p>
                    <p className="mt-0.5 font-medium text-ink">{b.name}</p>
                    <p className="text-sm text-muted">{s.actors[b.institution]?.name}</p>
                  </div>
                  <StatusBadge status={b.status} />
                </div>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-zinc-100">
                  <div className="h-full bg-brand" style={{ width: `${pct(spent, b.total)}%` }} />
                </div>
                <p className="mt-2 text-sm tabular-nums text-muted">
                  {crcShort(spent)} pagados de {crcShort(b.total)} ({pct(spent, b.total)} %)
                </p>
              </Card>
            </Link>
          );
        })}
      </div>

      <Card>
        <h2 className="font-semibold text-ink">Todos los pagos</h2>
        <p className="text-sm text-muted">Cada pago tiene su transacción en Stellar: tocá el monto para verla.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="py-2 pr-4">#</th>
                <th className="py-2 pr-4">Fecha</th>
                <th className="py-2 pr-4">Institución</th>
                <th className="py-2 pr-4">Proveedor</th>
                <th className="py-2 pr-4">Partida</th>
                <th className="py-2 pr-4">Objeto</th>
                <th className="py-2 pr-4 text-right">Monto</th>
                <th className="py-2">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {payments.map((e) => {
                const inst = s.budgets.find((b) => b.id === e.budgetId)?.institution ?? "";
                return (
                  <tr key={e.id}>
                    <td className="py-2 pr-4 text-muted">{e.id}</td>
                    <td className="py-2 pr-4 whitespace-nowrap text-muted">{fmtDate(e.requestedAt)}</td>
                    <td className="py-2 pr-4">{s.actors[inst]?.name}</td>
                    <td className="py-2 pr-4"><ActorName actor={s.actors[e.supplier]} address={e.supplier} /></td>
                    <td className="py-2 pr-4 text-muted">{e.lineCode}</td>
                    <td className="py-2 pr-4">{e.description}</td>
                    <td className="py-2 pr-4 text-right tabular-nums">
                      {paidTx.get(String(e.id)) ? (
                        <a className="hover:text-brand" href={txUrl(paidTx.get(String(e.id))!)} target="_blank" rel="noreferrer">
                          {crcShort(e.amount)} ↗
                        </a>
                      ) : (
                        crcShort(e.amount)
                      )}
                    </td>
                    <td className="py-2">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${publicStatus(e.status).className}`}>
                        {publicStatus(e.status).label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

export default function ExplorarPage() {
  return (
    <>
      <PageHeader eyebrow="Ciudadanía" title="Explorador público">
        Cualquier persona puede seguir el dinero: qué se presupuestó, a quién se le pagó, por qué y con qué transacción en Stellar.
      </PageHeader>
      <Suspense fallback={<Loading />}>
        <Explorer />
      </Suspense>
    </>
  );
}
