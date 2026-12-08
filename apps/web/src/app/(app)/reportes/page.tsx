import Link from "next/link";
import { Suspense } from "react";

import { T } from "@/components/t";
import { Card, Loading, PageHeader, Stat } from "@/components/ui";
import { liveChainState } from "@/lib/chain";
import { crcShort, fmtDate, txUrl } from "@/lib/format";
import { pick, type Locale } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";
import { buildReport, selectExpenses, type Group } from "@/lib/reports";

type Search = { budget?: string; q?: string };

function Table({ title, groups, total, note, locale }: { title: string; groups: Group[]; total: number; note?: string; locale: Locale }) {
  return (
    <Card>
      <h2 className="font-semibold text-ink">{title}</h2>
      {note && <p className="text-xs text-muted">{note}</p>}
      {groups.length === 0 ? (
        <p className="mt-3 text-sm text-muted">
          {pick(locale, "Sin pagos con estos filtros.", "No payments matching these filters.")}
        </p>
      ) : (
        <table className="mt-3 w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-muted">
              <th className="py-1 font-normal"></th>
              <th className="py-1 text-right font-normal">{pick(locale, "Pagos", "Payments")}</th>
              <th className="py-1 text-right font-normal">{pick(locale, "Pagado", "Paid")}</th>
              <th className="py-1 text-right font-normal">{pick(locale, "Retenido", "Retained")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {groups.map((g) => (
              <tr key={g.key}>
                <td className="py-2 pr-3">
                  <span className="text-ink">{g.label}</span>
                  {g.hint && <span className="block text-xs text-muted">{g.hint}</span>}
                  <span className="mt-1 block h-1 rounded bg-paper">
                    <span className="block h-1 rounded bg-brand" style={{ width: `${total ? Math.round((g.paid / total) * 100) : 0}%` }} />
                  </span>
                </td>
                <td className="py-2 text-right tabular-nums text-muted">{g.count}</td>
                <td className="py-2 text-right tabular-nums text-ink">{crcShort(g.paid)}</td>
                <td className="py-2 text-right tabular-nums text-muted">{g.retained ? crcShort(g.retained) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}

async function Report({ searchParams }: { searchParams: Promise<Search> }) {
  const [sp, s, locale] = await Promise.all([searchParams, liveChainState(), getLocale()]);
  const budget = Number(sp.budget) || undefined;
  const q = sp.q?.trim() || undefined;
  const r = buildReport(s, selectExpenses(s, { budget, q }));
  const csv = `/api/reportes/csv?${new URLSearchParams({ ...(budget ? { budget: String(budget) } : {}), ...(q ? { q } : {}) })}`;
  const monthMax = Math.max(1, ...r.byMonth.map((m) => m.paid));
  const institutions = new Set(r.payments.map((p) => p.institution).filter(Boolean));

  return (
    <div className="space-y-6">
      <form className="flex flex-wrap items-end gap-3 rounded-xl border border-line bg-white p-4" action="/reportes">
        <label className="text-sm">
          <span className="mb-1 block text-xs text-muted">{pick(locale, "Presupuesto", "Budget")}</span>
          <select name="budget" defaultValue={budget ?? ""} className="rounded-lg border border-line px-3 py-2">
            <option value="">{pick(locale, "Todos", "All")}</option>
            {s.budgets.map((b) => (
              <option key={b.id} value={b.id}>#{b.id} · {b.name}</option>
            ))}
          </select>
        </label>
        <label className="min-w-64 flex-1 text-sm">
          <span className="mb-1 block text-xs text-muted">
            {pick(locale, "¿Quién le pagó a…? Nombre o cédula del proveedor", "Who paid…? Supplier name or ID")}
          </span>
          <input
            name="q"
            defaultValue={q}
            placeholder={pick(locale, "Ej. Constructora o 3-101-…", "e.g. Constructora or 3-101-…")}
            className="w-full rounded-lg border border-line px-3 py-2"
          />
        </label>
        <button className="rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-black">
          {pick(locale, "Filtrar", "Filter")}
        </button>
        {(budget || q) && (
          <Link href="/reportes" className="py-2 text-sm text-muted hover:text-ink">
            {pick(locale, "Limpiar", "Clear")}
          </Link>
        )}
        <a href={csv} className="ml-auto rounded-lg border border-line px-4 py-2 text-sm font-medium text-ink hover:border-brand">
          {pick(locale, "Descargar CSV", "Download CSV")}
        </a>
      </form>

      {q && (
        <p className="rounded-lg bg-paper px-4 py-3 text-sm text-ink">
          {r.payments.length === 0
            ? pick(locale, `Ninguna institución le ha pagado a «${q}».`, `No institution has paid "${q}".`)
            : pick(
                locale,
                `«${q}» recibió ${crcShort(r.totalPaid)} de ${institutions.size} ${institutions.size === 1 ? "institución" : "instituciones"}: ${[...institutions].join(", ")}.`,
                `"${q}" received ${crcShort(r.totalPaid)} from ${institutions.size} ${institutions.size === 1 ? "institution" : "institutions"}: ${[...institutions].join(", ")}.`,
              )}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          label={pick(locale, "Pagado a proveedores", "Paid to suppliers")}
          value={crcShort(r.totalPaid)}
          hint={pick(locale, "incluye retenciones liberadas", "includes released retentions")}
        />
        <Stat
          label={pick(locale, "Retenido hasta el acta", "Retained pending receipt")}
          value={crcShort(r.totalRetained)}
          hint={pick(locale, "10 % de cada pago", "10% of each payment")}
        />
        <Stat
          label={pick(locale, "Movimientos", "Transactions")}
          value={String(r.payments.length)}
          hint={
            s.eventSource === "db"
              ? pick(locale, "historial completo", "full history")
              : pick(locale, "últimos ~7 días del RPC", "last ~7 days from RPC")
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Table title={pick(locale, "Por partida", "By budget line")} groups={r.byLine} total={r.totalPaid} locale={locale} />
        <Table title={pick(locale, "Por proveedor", "By supplier")} groups={r.bySupplier} total={r.totalPaid} locale={locale} />
      </div>

      <Card>
        <h2 className="font-semibold text-ink">{pick(locale, "Por mes", "By month")}</h2>
        {r.byMonth.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            {pick(locale, "Sin pagos con estos filtros.", "No payments matching these filters.")}
          </p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {r.byMonth.map((m) => (
              <li key={m.key} className="grid grid-cols-[6rem_1fr_7rem] items-center gap-3">
                <span className="text-muted">{m.label}</span>
                <span className="h-2 rounded bg-paper">
                  <span className="block h-2 rounded bg-brand" style={{ width: `${Math.round((m.paid / monthMax) * 100)}%` }} />
                </span>
                <span className="text-right tabular-nums text-ink">{crcShort(m.paid)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <h2 className="font-semibold text-ink">{pick(locale, "Movimientos", "Transactions")}</h2>
        <ul className="mt-3 divide-y divide-line text-sm">
          {r.payments.toReversed().map((p) => (
            <li key={`${p.txHash}-${p.kind}`} className="flex flex-wrap items-center justify-between gap-3 py-2">
              <div>
                <p className="text-ink">
                  #{p.expenseId} · {p.description}{" "}
                  <span className="text-xs text-muted">
                    {p.kind === "pago"
                      ? pick(locale, "pago 90 %", "90% payment")
                      : pick(locale, "retención liberada", "retention released")}
                  </span>
                </p>
                <p className="text-xs text-muted">
                  {fmtDate(p.at)} · {p.institution} → {p.supplierName} · {p.lineCode}
                </p>
              </div>
              <a href={txUrl(p.txHash)} target="_blank" rel="noreferrer" className="tabular-nums text-ink hover:text-brand">
                {crcShort(p.amount)}
              </a>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

export default function ReportesPage(props: PageProps<"/reportes">) {
  return (
    <>
      <PageHeader
        eyebrow={<T es="Para financiadores y contraloría" en="For funders and oversight" />}
        title={<T es="Reportes de ejecución" en="Execution reports" />}
      >
        <T
          es="Cuánto se pagó, en qué partida, a quién y cuándo. Todo sale del contrato en Stellar: no hay que esperar la liquidación ni pedirle informes a la institución."
          en="How much was paid, under which budget line, to whom, and when. Everything comes straight from the Stellar contract—no waiting for final reconciliation or requesting reports from the institution."
        />
      </PageHeader>
      <Suspense fallback={<Loading />}>
        <Report searchParams={props.searchParams as Promise<Search>} />
      </Suspense>
    </>
  );
}
