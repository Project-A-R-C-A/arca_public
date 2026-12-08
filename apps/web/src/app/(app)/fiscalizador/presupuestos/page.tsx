import Link from "next/link";
import { Suspense } from "react";

import { requirePageAccess } from "@/auth";
import { ApproveBudgetButton, CloseBudgetButton, ModifyBudgetForm } from "@/components/admin-forms";
import { FiscalTabs } from "@/components/fiscal-tabs";
import { T } from "@/components/t";
import { Card, LineBar, Loading, PageHeader, Stat, StatusBadge } from "@/components/ui";
import { liveChainState } from "@/lib/chain";
import { crcShort, fmtDate } from "@/lib/format";
import { pick } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";

async function Budgets() {
  await requirePageAccess("/fiscalizador/presupuestos");
  const [s, locale] = await Promise.all([liveChainState(), getLocale()]);
  const drafts = s.budgets.filter((b) => b.status === "Draft");
  const approved = s.budgets.filter((b) => b.status === "Approved");
  const closed = s.budgets.filter((b) => b.status === "Closed");
  // Lo que la tesorería tiene que poder pagar: lo aprobado que todavía no se pagó.
  const owed = approved.reduce((sum, b) => sum + b.total - b.lines.reduce((a, l) => a + l.spent, 0), 0);
  const draftTotal = drafts.reduce((sum, b) => sum + b.total, 0);
  const short = s.treasury < owed + draftTotal;

  return (
    <div className="space-y-10">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          label={pick(locale, "Tesorería del contrato", "Contract treasury")}
          value={crcShort(s.treasury)}
          hint={pick(locale, "CRC de prueba listo para pagar", "Test CRC ready for disbursement")}
        />
        <Stat
          label={pick(locale, "Comprometido sin pagar", "Unpaid commitments")}
          value={crcShort(owed)}
          hint={pick(locale, "presupuestos aprobados", "approved budgets")}
        />
        <Stat
          label={pick(locale, "Por aprobar", "Pending approval")}
          value={crcShort(draftTotal)}
          hint={pick(locale, `${drafts.length} en borrador`, `${drafts.length} in draft`)}
        />
      </div>
      {short && (
        <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {pick(
            locale,
            "La tesorería no alcanza para todo lo comprometido. El financiador puede depositar más desde su panel; si no, algunos pagos aprobados van a fallar.",
            "The treasury cannot cover all committed funds. The funder can deposit more from their panel; otherwise, some approved payments will fail.",
          )}
        </p>
      )}

      <section>
        <h2 className="text-lg font-semibold text-ink">
          {pick(locale, `Borradores por aprobar (${drafts.length})`, `Drafts pending approval (${drafts.length})`)}
        </h2>
        {drafts.length === 0 && (
          <p className="mt-2 text-muted">
            {pick(locale, "No hay presupuestos esperando aprobación.", "No budgets awaiting approval.")}
          </p>
        )}
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {drafts.map((b) => (
            <Card key={b.id}>
              <p className="text-xs text-muted">
                #{b.id} · {b.fiscalYear} · {pick(locale, "vence", "expires")} {fmtDate(b.expiresAt)}
              </p>
              <p className="font-medium text-ink">{b.name}</p>
              <p className="text-sm text-muted">
                {s.actors[b.createdBy]?.name} → {s.actors[b.institution]?.name} · {crcShort(b.total)}
              </p>
              <ul className="mt-3 space-y-1 text-sm">
                {b.lines.map((l) => (
                  <li key={l.code} className="flex justify-between gap-3">
                    <span className="text-ink">{l.code}</span>
                    <span className="tabular-nums text-muted">{crcShort(l.allocated)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4">
                <ApproveBudgetButton budgetId={b.id} />
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-ink">
          {pick(locale, `En ejecución (${approved.length})`, `Active (${approved.length})`)}
        </h2>
        <div className="mt-4 space-y-4">
          {approved.map((b) => (
            <Card key={b.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-muted">
                    #{b.id} · {pick(locale, "vence", "expires")} {fmtDate(b.expiresAt)}
                  </p>
                  <Link href={`/explorar/${b.id}`} className="font-medium text-ink hover:text-brand">{b.name}</Link>
                  <p className="text-sm text-muted">{s.actors[b.institution]?.name} · {crcShort(b.total)}</p>
                </div>
                <CloseBudgetButton budgetId={b.id} />
              </div>
              <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="space-y-4">
                  {b.lines.map((l) => <LineBar key={l.code} line={l} />)}
                </div>
                <div>
                  <p className="mb-2 text-sm font-medium text-ink">
                    {pick(locale, "Modificación presupuestaria", "Budget modification")}
                  </p>
                  <p className="mb-3 text-xs text-muted">
                    {pick(
                      locale,
                      "Mueve saldo libre de una partida a otra. Solo el fiscalizador puede hacerlo y queda registrado.",
                      "Moves available balance from one budget line to another. Only Oversight can perform this and it is recorded on-chain.",
                    )}
                  </p>
                  <ModifyBudgetForm budgetId={b.id} lines={b.lines.map((l) => ({ code: l.code, available: l.available }))} />
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {closed.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold text-ink">
            {pick(locale, `Cerrados (${closed.length})`, `Closed (${closed.length})`)}
          </h2>
          <ul className="mt-3 divide-y divide-line rounded-xl border border-line bg-white px-5">
            {closed.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <Link href={`/explorar/${b.id}`} className="text-ink hover:text-brand">#{b.id} · {b.name}</Link>
                <StatusBadge status={b.status} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default function PresupuestosPage() {
  return (
    <>
      <PageHeader eyebrow={<T es="Órgano fiscalizador" en="Oversight body" />} title={<T es="Presupuestos" en="Budgets" />}>
        <T
          es="Aprobar un presupuesto emite sus unidades presupuestarias: desde ese momento la institución puede ejecutarlo. Las modificaciones y el cierre también pasan por acá."
          en="Approving a budget issues its budget units: from that moment the institution can execute it. Modifications and closure also happen here."
        />
      </PageHeader>
      <FiscalTabs active="presupuestos" />
      <Suspense fallback={<Loading />}>
        <Budgets />
      </Suspense>
    </>
  );
}
