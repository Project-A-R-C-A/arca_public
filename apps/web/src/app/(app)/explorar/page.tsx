import Link from "next/link";
import { Suspense } from "react";

import { T } from "@/components/t";
import { ActorName, Card, Loading, PageHeader, StatusBadge } from "@/components/ui";
import { liveChainState } from "@/lib/chain";
import { crcShort, fmtDate, pct, publicStatus, txUrl } from "@/lib/format";
import { pick, type Locale } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";

function localizedPublicStatus(status: string, locale: Locale): { label: string; className: string } {
  const base = publicStatus(status);
  if (locale !== "en") return base;
  if (status === "Requested" || status === "Approved") return { ...base, label: "Pending" };
  if (status === "Rejected") return { ...base, label: "Rejected" };
  return { ...base, label: "Paid" };
}

async function Explorer() {
  const [s, locale] = await Promise.all([liveChainState(), getLocale()]);
  const payments = [...s.expenses].sort((a, b) => b.id - a.id);
  const paidTx = new Map(s.events.filter((e) => e.kind === "expense_executed").map((e) => [e.ref, e.txHash]));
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
        <h2 className="mb-3 text-[15px] font-bold text-ink">{pick(locale, "Pagos", "Payments")}</h2>
        <div className="tabla-caja">
          <table className="tabla">
            <thead>
              <tr>
                <th>{pick(locale, "Fecha", "Date")}</th>
                <th>{pick(locale, "Partida", "Budget line")}</th>
                <th>{pick(locale, "Objeto", "Description")}</th>
                <th>{pick(locale, "Institución", "Institution")}</th>
                <th>{pick(locale, "Proveedor", "Supplier")}</th>
                <th className="num">{pick(locale, "Monto", "Amount")}</th>
                <th>{pick(locale, "Estado", "Status")}</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((e) => {
                const inst = s.budgets.find((b) => b.id === e.budgetId)?.institution ?? "";
                const st = localizedPublicStatus(e.status, locale);
                return (
                  <tr key={e.id}>
                    <td>{fmtDate(e.requestedAt)}</td>
                    <td>{e.lineCode}</td>
                    <td className="ancha"><b>{e.description}</b></td>
                    <td>{s.actors[inst]?.name}</td>
                    <td><ActorName actor={s.actors[e.supplier]} address={e.supplier} /></td>
                    <td className="num">
                      {paidTx.get(String(e.id)) ? (
                        <a className="font-bold text-ink hover:text-accent" href={txUrl(paidTx.get(String(e.id))!)} target="_blank" rel="noreferrer">{crcShort(e.amount)} ↗</a>
                      ) : (
                        <b>{crcShort(e.amount)}</b>
                      )}
                    </td>
                    <td><span className={`rounded-full px-2 py-0.5 text-xs font-medium ${st.className}`}>{st.label}</span></td>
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
      <PageHeader eyebrow={<T es="Público" en="Public" />} title={<T es="Explorador" en="Explorer" />} />
      <Suspense fallback={<Loading cards={2} />}>
        <Explorer />
      </Suspense>
    </>
  );
}
