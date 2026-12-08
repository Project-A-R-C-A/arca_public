import Link from "next/link";
import { Suspense } from "react";

import { Card, Loading, PageHeader, Stat } from "@/components/ui";
import { liveChainState } from "@/lib/chain";
import { crcShort, fmtDate, txUrl } from "@/lib/format";
import { buildReport, selectExpenses, type Group } from "@/lib/reports";

type Search = { budget?: string; q?: string };

function Table({ title, groups, total, note }: { title: string; groups: Group[]; total: number; note?: string }) {
  return (
    <Card>
      <h2 className="font-semibold text-ink">{title}</h2>
      {note && <p className="text-xs text-muted">{note}</p>}
      {groups.length === 0 ? (
        <p className="mt-3 text-sm text-muted">Sin pagos con estos filtros.</p>
      ) : (
        <table className="mt-3 w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-muted">
              <th className="py-1 font-normal"></th>
              <th className="py-1 text-right font-normal">Pagos</th>
              <th className="py-1 text-right font-normal">Pagado</th>
              <th className="py-1 text-right font-normal">Retenido</th>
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
  const sp = await searchParams;
  const s = await liveChainState();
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
          <span className="mb-1 block text-xs text-muted">Presupuesto</span>
          <select name="budget" defaultValue={budget ?? ""} className="rounded-lg border border-line px-3 py-2">
            <option value="">Todos</option>
            {s.budgets.map((b) => (
              <option key={b.id} value={b.id}>#{b.id} · {b.name}</option>
            ))}
          </select>
        </label>
        <label className="min-w-64 flex-1 text-sm">
          <span className="mb-1 block text-xs text-muted">¿Quién le pagó a…? Nombre o cédula del proveedor</span>
          <input name="q" defaultValue={q} placeholder="Ej. Constructora o 3-101-…" className="w-full rounded-lg border border-line px-3 py-2" />
        </label>
        <button className="rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-black">Filtrar</button>
        {(budget || q) && <Link href="/reportes" className="py-2 text-sm text-muted hover:text-ink">Limpiar</Link>}
        <a href={csv} className="ml-auto rounded-lg border border-line px-4 py-2 text-sm font-medium text-ink hover:border-brand">
          Descargar CSV
        </a>
      </form>

      {q && (
        <p className="rounded-lg bg-paper px-4 py-3 text-sm text-ink">
          {r.payments.length === 0
            ? `Ninguna institución le ha pagado a «${q}».`
            : `«${q}» recibió ${crcShort(r.totalPaid)} de ${institutions.size} ${institutions.size === 1 ? "institución" : "instituciones"}: ${[...institutions].join(", ")}.`}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Pagado a proveedores" value={crcShort(r.totalPaid)} hint="incluye retenciones liberadas" />
        <Stat label="Retenido hasta el acta" value={crcShort(r.totalRetained)} hint="10 % de cada pago" />
        <Stat label="Movimientos" value={String(r.payments.length)} hint={s.eventSource === "db" ? "historial completo" : "últimos ~7 días del RPC"} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Table title="Por partida" groups={r.byLine} total={r.totalPaid} />
        <Table title="Por proveedor" groups={r.bySupplier} total={r.totalPaid} />
      </div>

      <Card>
        <h2 className="font-semibold text-ink">Por mes</h2>
        {r.byMonth.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Sin pagos con estos filtros.</p>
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
        <h2 className="font-semibold text-ink">Movimientos</h2>
        <ul className="mt-3 divide-y divide-line text-sm">
          {r.payments.toReversed().map((p) => (
            <li key={`${p.txHash}-${p.kind}`} className="flex flex-wrap items-center justify-between gap-3 py-2">
              <div>
                <p className="text-ink">
                  #{p.expenseId} · {p.description}{" "}
                  <span className="text-xs text-muted">{p.kind === "pago" ? "pago 90 %" : "retención liberada"}</span>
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
      <PageHeader eyebrow="Para financiadores y contraloría" title="Reportes de ejecución">
        Cuánto se pagó, en qué partida, a quién y cuándo. Todo sale del contrato en Stellar: no hay que esperar la liquidación ni
        pedirle informes a la institución.
      </PageHeader>
      <Suspense fallback={<Loading label="Armando el reporte…" />}>
        <Report searchParams={props.searchParams as Promise<Search>} />
      </Suspense>
    </>
  );
}
