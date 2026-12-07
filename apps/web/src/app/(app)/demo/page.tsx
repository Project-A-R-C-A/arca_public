import { Suspense } from "react";

import { DemoPanel } from "@/components/demo-panel";
import { Card, LineBar, Loading } from "@/components/ui";
import { dep, liveChainState } from "@/lib/chain";
import { demoBudget } from "@/lib/demo";
import { addrUrl, crcShort, fmtDate, paidAmount, txUrl } from "@/lib/format";

/** Las reglas del fondo tal como están guardadas en el contrato ahora mismo. */
async function FundRules() {
  const s = await liveChainState();
  const b = demoBudget(s);
  if (!b) return <p className="text-sm text-muted">El presupuesto de la demo no está desplegado.</p>;
  const suppliers = Object.values(s.actors).filter((a) => a.role === "Supplier" && a.active);
  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs text-muted">
          {s.actors[b.createdBy]?.name} → {s.actors[b.institution]?.name}
        </p>
        <p className="text-lg font-medium text-ink">{b.name} · {crcShort(b.total)}</p>
        <p className="text-sm text-muted">Se puede usar hasta el {fmtDate(b.expiresAt)}</p>
      </div>
      <div>
        <p className="mb-2 text-sm font-medium text-ink">En qué se puede gastar</p>
        <div className="space-y-4">
          {b.lines.map((l) => <LineBar key={l.code} line={l} />)}
        </div>
      </div>
      <div>
        <p className="mb-2 text-sm font-medium text-ink">A quién se le puede pagar</p>
        <ul className="flex flex-wrap gap-2 text-sm">
          {suppliers.map((a) => (
            <li key={a.address} className="rounded-full bg-paper px-3 py-1 text-ink ring-1 ring-line">{a.name}</li>
          ))}
        </ul>
      </div>
      <a href={addrUrl(dep.contractId)} target="_blank" rel="noreferrer" className="inline-block text-sm text-brand underline">
        Ver estas reglas en el contrato de Stellar
      </a>
    </div>
  );
}

/** Lo que cualquier persona puede comprobar sin pedirle nada a la institución. */
async function PublicTrail() {
  const s = await liveChainState();
  // Solo los pagos del fondo de la demo, para que cuadren con sus partidas.
  const b = demoBudget(s);
  const mine = s.expenses.filter((x) => x.budgetId === b?.id);
  const paid = s.events
    .filter((e) => e.kind === "expense_executed")
    .map((e) => ({ e, x: mine.find((x) => String(x.id) === e.ref) }))
    .filter(({ x }) => x)
    .toReversed()
    .slice(0, 6);
  const total = mine.reduce((a, e) => a + paidAmount(e), 0);
  const count = mine.filter((e) => paidAmount(e) > 0).length;
  return (
    <div>
      <p className="text-sm text-muted">
        {crcShort(total)} pagados de este fondo en {count} {count === 1 ? "pago" : "pagos"}. Cada uno tiene su transacción.
      </p>
      <ul className="mt-3 divide-y divide-line text-sm">
        {paid.map(({ e, x }) => (
          <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
            <span>
              <span className="text-ink">{x?.description ?? `Gasto #${e.ref}`}</span>
              <span className="block text-xs text-muted">
                {s.actors[x?.supplier ?? ""]?.name} · {x?.lineCode} · {fmtDate(e.closedAt)}
              </span>
            </span>
            <a href={txUrl(e.txHash)} target="_blank" rel="noreferrer" className="tabular-nums text-ink hover:text-brand">
              {crcShort(Number(e.data.amount) / 1e7)} ↗
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Igual que el primer sprint del scope of work de Instawards.
const NEXT = [
  "Firma desde la wallet de cada persona, sin llaves en el servidor",
  "Pagos grandes con dos firmas, la del financiador y la de quien revisa",
  "Historial permanente: el indexador guarda cada pago en una base de datos",
  "Puntaje de riesgo con precios de referencia de SICOP",
  "Revisión de seguridad del contrato antes de pasar a la red principal",
];

export default function Home() {
  return (
    <div className="space-y-12">
      <section className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-wider text-brand">El problema</p>
        <h1 className="mt-3 text-4xl font-semibold leading-tight tracking-tight text-ink sm:text-5xl">
          El dinero público se controla después de gastarlo.
        </h1>
        <p className="mt-4 text-lg text-muted">
          Un fondo se transfiere con un fin, pero quién lo recibe puede gastarlo en otra cosa, pagarle a quien quiera o cobrar dos
          veces la misma factura. El desvío aparece meses después, en la liquidación, cuando el dinero ya no está.
        </p>
        <p className="mt-4 text-lg text-ink">
          <span className="font-semibold">Arca</span> pasa el control de después a antes. Las reglas del fondo viven en un
          contrato de Stellar: el dinero solo sale si las cumple, va directo al proveedor y el pago queda público.
        </p>
        <p className="mt-3 text-sm text-muted">
          Seguir el dinero no basta: Arca impide el pago indebido antes de que ocurra. Si un pago rompe una regla, la transacción no
          existe.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand">1 · Las reglas del fondo</p>
          <div className="mt-3">
            <Suspense fallback={<Loading />}>
              <FundRules />
            </Suspense>
          </div>
        </Card>
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand">2 · Intente un pago</p>
          <p className="mb-4 mt-1 text-sm text-muted">
            Aquí usted es la municipalidad. Elija un pago: cada intento va de verdad al contrato en Stellar Testnet.
          </p>
          <DemoPanel />
        </Card>
      </section>

      <section>
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand">3 · La prueba es pública</p>
          <Suspense fallback={<Loading />}>
            <PublicTrail />
          </Suspense>
        </Card>
      </section>

      <section className="max-w-3xl text-sm text-muted">
        <p className="font-medium text-ink">Lo que sigue en el primer sprint</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {NEXT.map((n) => <li key={n}>{n}</li>)}
        </ul>
      </section>
    </div>
  );
}
