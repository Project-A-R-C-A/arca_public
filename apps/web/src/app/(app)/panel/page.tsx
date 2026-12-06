import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";

import { getChainState } from "@/lib/chain";
import { STATUS_LABEL, crcShort, pct } from "@/lib/format";
import { HIGH, scoreExpense } from "@/lib/risk";
import type { Expense } from "@/lib/types";

/*
 * Panel de Arca, copiado del tablero de Vyxa:
 * saludo con resumen · atajos · qué pide atención · pieza oscura con la
 * gráfica de la semana · tres cifras · detalle en dos columnas.
 */

const TZ = "America/Costa_Rica";
const DAY = 86_400_000;

const saludo = (d: Date) => {
  const h = Number(d.toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: TZ }));
  return h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
};
const diaCR = (ms: number) => new Date(ms).toLocaleDateString("en-CA", { timeZone: TZ }); // AAAA-MM-DD
const diaCorto = (ms: number) => new Date(ms).toLocaleDateString("es-CR", { weekday: "short", timeZone: TZ }).replace(".", "");

const hace = (ms: number, now: number) => {
  const min = Math.round((now - ms) / 60_000);
  if (min < 60) return min < 1 ? "ahora" : `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? "ayer" : `hace ${d} días`;
};

const ATAJOS = [
  { href: "/fiscalizador", label: "Revisar pagos", d: "M9 12l2 2 4-4M12 3l7.5 3v5.5c0 4.4-3 7.6-7.5 9.5-4.5-1.9-7.5-5.1-7.5-9.5V6L12 3Z" },
  { href: "/ejecutor/muni", label: "Pedir un pago", d: "M12 5v14M5 12h14" },
  { href: "/explorar", label: "Presupuestos", d: "M4 19h16M7 16V9m5 7V5m5 11v-4" },
  { href: "/proveedor", label: "Proveedores", d: "M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6" },
];

const DOT: Record<string, string> = {
  Requested: "bg-amber-500",
  Approved: "bg-sky-500",
  Executed: "bg-emerald-500",
  Rejected: "bg-red-500",
};

/** Gráfica de área de 7 días, en SVG (sin librerías). */
function Area({ points }: { points: { label: string; value: number; title: string }[] }) {
  const W = 600;
  const H = 150;
  const max = Math.max(1, ...points.map((p) => p.value));
  const x = (i: number) => (i / (points.length - 1)) * W;
  const y = (v: number) => H - 8 - (v / max) * (H - 24);
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.value)}`).join(" ");
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-36 w-full overflow-visible sm:h-40" preserveAspectRatio="none" role="img" aria-label="Pagos de los últimos 7 días">
        <defs>
          <linearGradient id="area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#e9a6ba" stopOpacity="0.55" />
            <stop offset="1" stopColor="#e9a6ba" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`${line} L${W},${H} L0,${H} Z`} fill="url(#area)" />
        <path d={line} fill="none" stroke="#e9a6ba" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        {points.map((p, i) => (
          <circle key={i} cx={x(i)} cy={y(p.value)} r="4" fill="#17050b" stroke="#e9a6ba" strokeWidth="2" vectorEffect="non-scaling-stroke">
            <title>{p.title}</title>
          </circle>
        ))}
      </svg>
      <div className="mt-1 flex justify-between text-[11px] capitalize text-white/50">
        {points.map((p, i) => (
          <span key={i}>{p.label}</span>
        ))}
      </div>
    </div>
  );
}

async function Panel() {
  await io();
  const now = new Date();
  const nowMs = now.getTime();
  const s = await getChainState();

  const live = s.budgets.filter((b) => b.status !== "Draft");
  const total = live.reduce((a, b) => a + b.total, 0);
  const lines = live.flatMap((b) => b.lines);
  const pagado = lines.reduce((a, l) => a + l.spent, 0);
  const reservado = lines.reduce((a, l) => a + l.committed, 0);
  const libre = Math.max(0, total - pagado - reservado);

  const by = (st: Expense["status"]) => s.expenses.filter((e) => e.status === st);
  const pendientes = by("Requested");
  const pagos = by("Executed");
  const frenados = by("Rejected");
  const sum = (xs: Expense[]) => xs.reduce((a, e) => a + e.amount, 0);
  const proveedores = new Set(pagos.map((e) => e.supplier)).size;

  const institutionOf = (id: number) => s.budgets.find((b) => b.id === id)?.institution ?? "";
  const riesgos = await Promise.all(
    pendientes.map((e) =>
      scoreExpense({
        expense: e,
        supplierName: s.actors[e.supplier]?.name ?? "el proveedor",
        context: s.expenses.filter((x) => institutionOf(x.budgetId) === institutionOf(e.budgetId)),
      }),
    ),
  );
  const altos = riesgos.filter((r) => r.score >= HIGH).length;
  const aprobados = by("Approved");

  // Semana: pagos ejecutados por día (hora de Costa Rica).
  const semana = Array.from({ length: 7 }, (_, i) => nowMs - (6 - i) * DAY).map((ms) => {
    const key = diaCR(ms);
    const delDia = pagos.filter((e) => diaCR(e.updatedAt) === key);
    const v = sum(delDia);
    return { label: i_label(ms, nowMs), value: v, title: `${diaCorto(ms)} · ${crcShort(v)} · ${delDia.length} pagos` };
  });
  const totalSemana = semana.reduce((a, p) => a + p.value, 0);

  const atencion = [
    { n: pendientes.length, text: pendientes.length === 1 ? "pago por revisar" : "pagos por revisar", href: "/fiscalizador", red: false },
    { n: altos, text: "con riesgo alto", href: "/fiscalizador", red: true },
    { n: aprobados.length, text: aprobados.length === 1 ? "aprobado sin pagar" : "aprobados sin pagar", href: "/ejecutor/muni", red: false },
  ].filter((a) => a.n > 0);
  const grave = altos > 0;

  const fecha = now.toLocaleDateString("es-CR", { weekday: "long", day: "numeric", month: "long", timeZone: TZ }).replace(/^./, (c) => c.toUpperCase());
  const recientes = [...s.expenses].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 5);
  const instituciones = [...new Set(live.map((b) => b.institution))];

  const card = "rounded-2xl border border-edge bg-white";

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-4">
      {/* Saludo: en texto, sin bloque de color */}
      <header>
        <p className="text-xs font-extrabold uppercase tracking-[0.06em] text-slate-blue">{fecha}</p>
        <h2 className="mt-1 text-[28px] font-extrabold leading-tight tracking-[-0.02em]">{saludo(now)}</h2>
        <p className="mt-1 text-[14.5px] text-slate-blue">
          Quedan <b className="text-ink-blue">{crcShort(libre)}</b> libres en {live.length} presupuestos.{" "}
          {frenados.length > 0 && <span className="font-bold text-emerald-700">Arca frenó {crcShort(sum(frenados))} que no cumplían.</span>}
        </p>
      </header>

      {/* Atajos: fila compacta */}
      <nav aria-label="Atajos" className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {ATAJOS.map((a) => (
          <Link key={a.href} href={a.href} className="inline-flex h-9 shrink-0 items-center gap-2 rounded-[10px] border border-edge bg-white px-3.5 text-[13.5px] font-bold transition-colors hover:border-steel hover:text-accent">
            <svg aria-hidden viewBox="0 0 24 24" className="size-[18px] text-steel" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d={a.d} />
            </svg>
            {a.label}
          </Link>
        ))}
      </nav>

      {/* Lo que pide atención */}
      {atencion.length > 0 ? (
        <div role="status" className={`flex flex-wrap items-center gap-x-3.5 gap-y-2 rounded-xl border px-3.5 py-2.5 text-[13.5px] ${grave ? "border-red-200 bg-red-50" : "border-amber-200 bg-amber-50"}`}>
          <span className={`grid size-[22px] place-items-center rounded-full text-[13px] font-black text-white ${grave ? "bg-red-600" : "bg-amber-600"}`}>!</span>
          <b className={grave ? "text-red-900" : "text-amber-900"}>{atencion.length === 1 ? "1 cosa pide tu atención" : `${atencion.length} cosas piden tu atención`}</b>
          <div className="flex flex-wrap gap-1.5 sm:ml-auto">
            {atencion.map((a) => (
              <Link key={a.text} href={a.href} className="inline-flex items-center gap-1.5 rounded-full border border-edge bg-white px-2.5 py-1 text-[12.5px] hover:border-steel">
                <i className={`size-2 rounded-full ${a.red ? "bg-red-600" : "bg-amber-600"}`} />
                <strong>{a.n}</strong> {a.text}
              </Link>
            ))}
          </div>
        </div>
      ) : (
        <div role="status" className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[13.5px]">
          <span className="grid size-[22px] place-items-center rounded-full bg-emerald-600 text-[13px] font-black text-white">✓</span>
          <b className="text-emerald-900">Todo en orden: no hay nada pendiente.</b>
        </div>
      )}

      {/* Pieza principal, oscura: lo pagado y la gráfica de la semana */}
      <section className="hero-dark grid gap-6 rounded-[20px] p-5 text-white shadow-[0_20px_40px_-28px_rgba(43,11,23,0.8)] sm:px-7 sm:py-6 lg:grid-cols-[minmax(260px,0.9fr)_minmax(0,1.6fr)]">
        <div className="flex flex-col gap-2.5">
          <span className="text-[11.5px] font-extrabold uppercase tracking-[0.08em] text-white/60">Pagado a proveedores</span>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <b className="text-[40px] font-extrabold leading-none tracking-[-0.02em] tabular-nums sm:text-[46px]">{crcShort(pagado)}</b>
            <em className="rounded-full bg-white/10 px-2.5 py-1 text-[12.5px] font-extrabold not-italic text-rose">{pct(pagado, total)} % del total</em>
          </div>
          <div className="mt-auto grid grid-cols-3 gap-4 border-t border-white/10 pt-3.5">
            <div>
              <small className="block text-xs text-white/60">Pagos</small>
              <b className="text-lg font-extrabold">{pagos.length}</b>
            </div>
            <div>
              <small className="block text-xs text-white/60">Proveedores</small>
              <b className="text-lg font-extrabold">{proveedores}</b>
            </div>
            <div>
              <small className="block text-xs text-white/60">Frenado</small>
              <b className="text-lg font-extrabold">{crcShort(sum(frenados))}</b>
            </div>
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-[11.5px] font-extrabold uppercase tracking-[0.08em] text-white/60">Últimos 7 días · {crcShort(totalSemana)}</span>
          <Area points={semana} />
        </div>
      </section>

      {/* Tres cifras simples */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <div className={`${card} grid content-start gap-1 px-3 py-3 sm:px-5 sm:py-4`}>
          <small className="text-[10.5px] font-extrabold uppercase leading-tight tracking-[0.05em] text-slate-blue sm:text-xs">Presupuesto aprobado</small>
          <b className="text-lg font-extrabold tracking-[-0.02em] tabular-nums sm:text-[26px]">{crcShort(total)}</b>
          <span className="hidden text-[13px] font-semibold text-slate-blue sm:block">En {live.length} presupuestos</span>
        </div>
        <Link href="/explorar" className={`${card} grid content-start gap-1 px-3 py-3 sm:px-5 sm:py-4 transition-colors hover:border-steel`}>
          <small className="text-[10.5px] font-extrabold uppercase leading-tight tracking-[0.05em] text-slate-blue sm:text-xs">Libre para usar</small>
          <b className="text-lg font-extrabold tracking-[-0.02em] tabular-nums sm:text-[26px]">{crcShort(libre)}</b>
          <span className="hidden text-[13px] font-semibold text-slate-blue sm:block">{crcShort(reservado)} en trámite →</span>
        </Link>
        <Link href="/fiscalizador" className={`${card} grid content-start gap-1 px-3 py-3 sm:px-5 sm:py-4 transition-colors hover:border-steel`}>
          <small className="text-[10.5px] font-extrabold uppercase leading-tight tracking-[0.05em] text-slate-blue sm:text-xs">Por revisar</small>
          <b className="text-lg font-extrabold tracking-[-0.02em] tabular-nums sm:text-[26px]">{crcShort(sum(pendientes))}</b>
          <span className={`hidden text-[13px] font-semibold sm:block ${altos > 0 ? "text-red-700" : "text-slate-blue"}`}>
            {pendientes.length === 0 ? "Nada pendiente" : altos > 0 ? `${altos} con riesgo alto →` : `${pendientes.length} por revisar →`}
          </span>
        </Link>
      </div>

      {/* Detalle: dos columnas y las instituciones abajo */}
      <section className={`${card} grid gap-x-10 gap-y-6 px-5 py-5 sm:px-6 lg:grid-cols-2`}>
        <div className="min-w-0">
          <h3 className="mb-2 text-[15px] font-bold">Presupuestos</h3>
          {live.map((b, k) => {
            const sp = b.lines.reduce((a, l) => a + l.spent, 0);
            return (
              <Link key={b.id} href={`/explorar/${b.id}`} className="flex items-center gap-3 rounded-lg py-2 text-sm hover:text-accent">
                <span className="grid size-[22px] shrink-0 place-items-center rounded-md bg-mist text-xs font-extrabold text-slate-blue">{k + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{b.name}</span>
                  <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-edge">
                    <span className="block h-full rounded-full bg-accent" style={{ width: `${pct(sp, b.total)}%` }} />
                  </span>
                </span>
                <b className="shrink-0 tabular-nums">{pct(sp, b.total)} %</b>
              </Link>
            );
          })}
        </div>
        <div className="min-w-0">
          <h3 className="mb-2 text-[15px] font-bold">Últimos pagos</h3>
          {recientes.map((e) => (
            <div key={e.id} className="flex items-center gap-3 py-2 text-sm">
              <i className={`size-2 shrink-0 rounded-full ${DOT[e.status] ?? "bg-edge"}`} />
              <span className="min-w-0 flex-1">
                <span className="block truncate">{e.description}</span>
                <small className="text-xs text-slate-blue">{STATUS_LABEL[e.status]} · {hace(e.updatedAt, nowMs)}</small>
              </span>
              <b className={`shrink-0 tabular-nums ${e.status === "Rejected" ? "text-slate-blue/60 line-through" : ""}`}>{crcShort(e.amount)}</b>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-edge pt-3.5 text-[13.5px] text-slate-blue lg:col-span-2">
          <b className="text-ink-blue">Instituciones:</b>
          {instituciones.map((a) => (
            <span key={a} className="inline-flex items-center gap-1.5">
              <i className="size-2 rounded-full bg-emerald-600" />
              {s.actors[a]?.name ?? "Institución"}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}

/** Etiqueta del eje: «hoy» para el último día, si no el día corto. */
function i_label(ms: number, now: number) {
  return diaCR(ms) === diaCR(now) ? "hoy" : diaCorto(ms);
}

function Esqueleto() {
  const b = "animate-pulse rounded-2xl bg-edge/60";
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-4" aria-label="Cargando el panel">
      <div className={`h-20 w-2/3 ${b}`} />
      <div className={`h-9 w-1/2 ${b}`} />
      <div className={`h-11 ${b}`} />
      <div className={`h-60 ${b}`} />
      <div className="grid gap-3 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`h-24 ${b}`} />
        ))}
      </div>
    </div>
  );
}

export default function PanelPage() {
  return (
    <Suspense fallback={<Esqueleto />}>
      <Panel />
    </Suspense>
  );
}
