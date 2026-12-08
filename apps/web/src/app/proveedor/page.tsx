import { Suspense } from "react";

import { Card, Loading, PageHeader, StatusBadge, TxLink } from "@/components/ui";
import { liveChainState } from "@/lib/chain";
import { addrUrl, crcShort, fmtDate, paidAmount, shortAddr } from "@/lib/format";

async function Suppliers() {
  const s = await liveChainState();
  const suppliers = Object.values(s.actors).filter((a) => a.role === "Supplier");
  const paidTx = new Map(s.events.filter((e) => e.kind === "expense_executed").map((e) => [e.ref, e.txHash]));

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {suppliers.map((sup) => {
        const mine = s.expenses.filter((e) => e.supplier === sup.address).sort((a, b) => b.id - a.id);
        return (
          <Card key={sup.address}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-medium text-ink">{sup.name}</p>
                <p className="text-xs text-muted">
                  Céd. {sup.legalId} ·{" "}
                  <a className="font-mono hover:text-brand" href={addrUrl(sup.address)} target="_blank" rel="noreferrer">
                    {shortAddr(sup.address)}
                  </a>
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted">Saldo recibido</p>
                <p className="font-semibold tabular-nums text-ink">{crcShort(s.balances[sup.address] ?? 0)} CRC</p>
              </div>
            </div>
            <ul className="mt-4 divide-y divide-line">
              {mine.length === 0 && <li className="py-2 text-sm text-muted">Sin pagos todavía.</li>}
              {mine.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <div>
                    <p className="text-ink">{e.description}</p>
                    <p className="text-xs text-muted">
                      {fmtDate(e.updatedAt)}
                      {e.status === "Executed" && ` · ${crcShort(e.retained)} retenidos hasta el acta de recepción`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums" title={`Solicitado ${crcShort(e.amount)}`}>
                      {crcShort(paidAmount(e) || e.amount)}
                    </span>
                    <StatusBadge status={e.status} />
                    {paidTx.get(String(e.id)) && <TxLink hash={paidTx.get(String(e.id))} label="comprobante" />}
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
      <PageHeader eyebrow="Proveedores" title="Estado de pagos">
        Cada proveedor ve sus pagos pendientes y pagados. El comprobante es la transacción en Stellar, verificable por cualquiera.
      </PageHeader>
      <Suspense fallback={<Loading />}>
        <Suppliers />
      </Suspense>
    </>
  );
}
