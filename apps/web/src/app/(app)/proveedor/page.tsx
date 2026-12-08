import { Suspense } from "react";

import { requirePageAccess } from "@/auth";
import { T } from "@/components/t";
import { Card, Loading, PageHeader, StatusBadge, TxLink } from "@/components/ui";
import { liveChainState } from "@/lib/chain";
import { addrUrl, crcShort, fmtDate, paidAmount, shortAddr } from "@/lib/format";
import { pick } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";

async function Suppliers() {
  await requirePageAccess("/proveedor");
  const [s, locale] = await Promise.all([liveChainState(), getLocale()]);
  const suppliers = Object.values(s.actors).filter((a) => a.role === "Supplier");
  const paidTx = new Map(s.events.filter((e) => e.kind === "expense_executed").map((e) => [e.ref, e.txHash]));

  return (
    <div className="entra grid gap-3 md:grid-cols-2">
      {suppliers.map((sup) => {
        const mine = s.expenses.filter((e) => e.supplier === sup.address).sort((a, b) => b.id - a.id);
        return (
          <Card key={sup.address}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-bold text-ink">{sup.name}</p>
                <p className="text-xs text-muted">
                  {pick(locale, "Céd.", "ID")} {sup.legalId} ·{" "}
                  <a className="font-mono hover:text-brand" href={addrUrl(sup.address)} target="_blank" rel="noreferrer">
                    {shortAddr(sup.address)}
                  </a>
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted">{pick(locale, "Recibido", "Received")}</p>
                <p className="font-extrabold tabular-nums text-ink">{crcShort(s.balances[sup.address] ?? 0)}</p>
              </div>
            </div>
            <ul className="mt-4 divide-y divide-line">
              {mine.length === 0 && (
                <li className="py-2 text-sm text-muted">{pick(locale, "Sin pagos.", "No payments.")}</li>
              )}
              {mine.map((e) => (
                <li key={e.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate text-ink">{e.description}</p>
                    <p className="text-xs text-muted">
                      {fmtDate(e.updatedAt)}
                      {e.status === "Executed" &&
                        pick(locale, ` · ${crcShort(e.retained)} retenidos`, ` · ${crcShort(e.retained)} retained`)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums" title={pick(locale, `Solicitado ${crcShort(e.amount)}`, `Requested ${crcShort(e.amount)}`)}>
                      {crcShort(paidAmount(e) || e.amount)}
                    </span>
                    <StatusBadge status={e.status} />
                    {paidTx.get(String(e.id)) && <TxLink hash={paidTx.get(String(e.id))} label="tx" />}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        );
      })}
    </div>
  );
}

export default function ProveedorPage() {
  return (
    <>
      <PageHeader eyebrow={<T es="Proveedores" en="Suppliers" />} title={<T es="Pagos recibidos" en="Payments received" />} />
      <Suspense fallback={<Loading cards={2} rows={3} />}>
        <Suppliers />
      </Suspense>
    </>
  );
}
