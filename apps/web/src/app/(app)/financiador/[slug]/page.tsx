import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { CreateBudgetForm, DepositForm } from "@/components/admin-forms";
import { Card, Loading, Stat, StatusBadge } from "@/components/ui";
import { FUNDERS, liveChainState, isFunder } from "@/lib/chain";
import { crcShort, fmtDate, pct } from "@/lib/format";

export function generateStaticParams() {
  return Object.keys(FUNDERS).map((slug) => ({ slug }));
}

const COPY = {
  autoridad: "Asigna presupuesto público a gobiernos locales y otras instituciones.",
  cooperacion: "Donante de cooperación internacional que financia proyectos ejecutados por ONG.",
} as const;

async function Funder({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isFunder(slug)) notFound();
  const s = await liveChainState();
  const me = FUNDERS[slug].address;
  const mine = s.budgets.filter((b) => b.createdBy === me).sort((a, b) => b.id - a.id);
  const institutions = Object.values(s.actors)
    .filter((a) => a.role === "Institution" && a.active)
    .map((a) => ({ address: a.address, name: a.name }));
  const total = mine.reduce((a, b) => a + b.total, 0);
  const spent = mine.reduce((a, b) => a + b.lines.reduce((x, l) => x + l.spent, 0), 0);
  const defaultYear = Math.max(2026, ...s.budgets.map((b) => b.fiscalYear));

  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand">Financiador</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-ink">{s.actors[me]?.name}</h1>
        <p className="mt-2 max-w-3xl text-muted">
          {COPY[slug]} Define en qué se puede gastar cada colón: partidas, plazo e institución. Después sigue la ejecución en
          tiempo real, sin esperar la liquidación.
        </p>
        <nav className="mt-4 flex gap-2 text-sm">
          {Object.keys(FUNDERS).map((k) => (
            <Link
              key={k}
              href={`/financiador/${k}`}
              className={`rounded-full px-3 py-1 ${k === slug ? "bg-ink text-white" : "border border-line text-muted hover:text-ink"}`}
            >
              {s.actors[FUNDERS[k as keyof typeof FUNDERS].address]?.name ?? k}
            </Link>
          ))}
        </nav>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Asignado" value={crcShort(total)} hint={`${mine.length} presupuestos`} />
        <Stat label="Ejecutado" value={crcShort(spent)} hint={`${pct(spent, total)} % pagado a proveedores`} />
        <Stat label="Tesorería del contrato" value={crcShort(s.treasury)} hint="compartida por todos los fondos de la demo" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <h2 className="font-semibold text-ink">Nuevo presupuesto</h2>
          <p className="mb-4 text-sm text-muted">
            Queda en borrador hasta que el fiscalizador lo apruebe. Las partidas no pueden sumar más que el total.
          </p>
          <CreateBudgetForm funder={slug} institutions={institutions} defaultYear={defaultYear} />
        </Card>
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <h2 className="font-semibold text-ink">Depositar en la tesorería</h2>
            <p className="mb-4 text-sm text-muted">
              En la demo se acuña CRC de prueba. En producción sería un depósito real que entra por un anchor.
            </p>
            <DepositForm />
          </Card>
          <Card>
            <h2 className="font-semibold text-ink">Mis presupuestos</h2>
            {mine.length === 0 && <p className="mt-2 text-sm text-muted">Todavía no creaste ninguno.</p>}
            <ul className="mt-3 divide-y divide-line">
              {mine.map((b) => {
                const paid = b.lines.reduce((x, l) => x + l.spent, 0);
                return (
                  <li key={b.id} className="py-3">
                    <div className="flex items-start justify-between gap-3">
                      <Link href={`/explorar/${b.id}`} className="text-sm font-medium text-ink hover:text-brand">
                        #{b.id} · {b.name}
                      </Link>
                      <StatusBadge status={b.status} />
                    </div>
                    <p className="text-xs text-muted">
                      {s.actors[b.institution]?.name} · {crcShort(paid)} de {crcShort(b.total)} · vence {fmtDate(b.expiresAt)}
                    </p>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function FinanciadorPage(props: PageProps<"/financiador/[slug]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Funder params={props.params} />
    </Suspense>
  );
}
