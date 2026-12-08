import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { requirePageAccess } from "@/auth";
import { CreateBudgetForm, DepositForm } from "@/components/admin-forms";
import { Card, Loading, Stat, StatusBadge } from "@/components/ui";
import { FUNDERS, liveChainState, isFunder } from "@/lib/chain";
import { crcShort, fmtDate, pct } from "@/lib/format";
import { pick } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";

export function generateStaticParams() {
  return Object.keys(FUNDERS).map((slug) => ({ slug }));
}

const COPY = {
  autoridad: {
    es: "Asigna presupuesto público a gobiernos locales y otras instituciones.",
    en: "Allocates public budgets to local governments and other institutions.",
  },
  cooperacion: {
    es: "Donante de cooperación internacional que financia proyectos ejecutados por ONG.",
    en: "International cooperation donor funding projects executed by NGOs.",
  },
} as const;

async function Funder({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isFunder(slug)) notFound();
  await requirePageAccess(`/financiador/${slug}`);
  const [s, locale] = await Promise.all([liveChainState(), getLocale()]);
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
        <p className="text-xs font-semibold uppercase tracking-wider text-brand">{pick(locale, "Financiador", "Funder")}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-ink">{s.actors[me]?.name}</h1>
        <p className="mt-2 max-w-3xl text-muted">
          {pick(locale, COPY[slug].es, COPY[slug].en)}{" "}
          {pick(
            locale,
            "Define en qué se puede gastar cada colón: partidas, plazo e institución. Después sigue la ejecución en tiempo real, sin esperar la liquidación.",
            "Defines how every colón can be spent: budget lines, deadline, and institution. Then tracks execution in real time without waiting for final reconciliation.",
          )}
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
        <Stat
          label={pick(locale, "Asignado", "Allocated")}
          value={crcShort(total)}
          hint={pick(locale, `${mine.length} presupuestos`, `${mine.length} ${mine.length === 1 ? "budget" : "budgets"}`)}
        />
        <Stat
          label={pick(locale, "Ejecutado", "Executed")}
          value={crcShort(spent)}
          hint={pick(locale, `${pct(spent, total)} % pagado a proveedores`, `${pct(spent, total)}% paid to suppliers`)}
        />
        <Stat
          label={pick(locale, "Tesorería del contrato", "Contract treasury")}
          value={crcShort(s.treasury)}
          hint={pick(locale, "compartida por todos los fondos de la demo", "shared across all demo funds")}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <h2 className="font-semibold text-ink">{pick(locale, "Nuevo presupuesto", "New budget")}</h2>
          <p className="mb-4 text-sm text-muted">
            {pick(
              locale,
              "Queda en borrador hasta que el fiscalizador lo apruebe. Las partidas no pueden sumar más que el total.",
              "Stays in draft until Oversight approves it. Budget lines cannot exceed the total.",
            )}
          </p>
          <CreateBudgetForm funder={slug} institutions={institutions} defaultYear={defaultYear} />
        </Card>
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <h2 className="font-semibold text-ink">{pick(locale, "Depositar en la tesorería", "Deposit to treasury")}</h2>
            <p className="mb-4 text-sm text-muted">
              {pick(
                locale,
                "En la demo se acuña CRC de prueba. En producción sería un depósito real que entra por un anchor.",
                "In this demo, test CRC is minted. In production, this would be a real deposit coming through an anchor.",
              )}
            </p>
            <DepositForm />
          </Card>
          <Card>
            <h2 className="font-semibold text-ink">{pick(locale, "Mis presupuestos", "My budgets")}</h2>
            {mine.length === 0 && (
              <p className="mt-2 text-sm text-muted">
                {pick(locale, "Todavía no creaste ninguno.", "You haven't created any yet.")}
              </p>
            )}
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
                      {s.actors[b.institution]?.name} · {crcShort(paid)} {pick(locale, "de", "of")} {crcShort(b.total)} · {pick(locale, "vence", "expires")} {fmtDate(b.expiresAt)}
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
