import Link from "next/link";
import type { ReactNode } from "react";

import { en } from "@/lib/en";
import { STATUS_LABEL, addrUrl, crcShort, pct, shortAddr, txUrl } from "@/lib/format";
import type { Actor, Line } from "@/lib/types";

export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <header className="mb-5 sm:mb-6">
      {eyebrow && <p className="text-xs font-extrabold uppercase tracking-[0.06em] text-muted">{eyebrow}</p>}
      <h1 className="mt-1 text-[26px] font-extrabold leading-tight tracking-[-0.02em] text-ink sm:text-[28px]">{title}</h1>
      {children && <div className="mt-1 max-w-2xl text-[14.5px] text-muted">{children}</div>}
    </header>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-edge bg-white p-4 sm:p-5 ${className}`}>{children}</section>;
}

export function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card>
      <p className="text-[11px] font-extrabold uppercase tracking-[0.05em] text-muted">{label}</p>
      <p className="mt-1 text-xl font-extrabold tracking-[-0.02em] tabular-nums text-ink sm:text-2xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </Card>
  );
}

const STATUS_STYLE: Record<string, string> = {
  Requested: "bg-amber-50 text-amber-800 ring-amber-200",
  Approved: "bg-sky-50 text-sky-800 ring-sky-200",
  Executed: "bg-teal-50 text-teal-800 ring-teal-200",
  Delivered: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  Withheld: "bg-orange-50 text-orange-800 ring-orange-200",
  Rejected: "bg-rose-50 text-rose-800 ring-rose-200",
  Draft: "bg-zinc-50 text-zinc-700 ring-zinc-200",
  Closed: "bg-zinc-100 text-zinc-700 ring-zinc-300",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_STYLE[status] ?? ""}`}>
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}

export function RiskBadge({ score }: { score: number }) {
  const style =
    score >= 70 ? "bg-rose-600 text-white" : score >= 40 ? "bg-amber-400 text-amber-950" : "bg-emerald-600 text-white";
  const label = score >= 70 ? "high" : score >= 40 ? "medium" : "low";
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums ${style}`}>
      {score}/100 · {label}
    </span>
  );
}

export function LineBar({ line }: { line: Line }) {
  const spent = pct(line.spent, line.allocated);
  const committed = pct(line.committed, line.allocated);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4 text-sm">
        <span className="font-medium text-ink">{en(line.code)}</span>
        <span className="tabular-nums text-muted">
          {crcShort(line.available)} / {crcShort(line.allocated)}
        </span>
      </div>
      <div className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-zinc-100">
        <div className="bg-brand" style={{ width: `${spent}%` }} title={`Paid: ${crcShort(line.spent)}`} />
        <div className="bg-amber-400" style={{ width: `${committed}%` }} title={`Reserved: ${crcShort(line.committed)}`} />
      </div>
      <div className="mt-1 flex gap-4 text-xs text-muted">
        <span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-brand" />Paid</span>
        <span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-amber-400" />Reserved</span>
      </div>
    </div>
  );
}

export function ActorName({ actor, address }: { actor?: Actor; address: string }) {
  return (
    <span>
      <span className="text-ink">{actor?.name ? en(actor.name) : shortAddr(address)}</span>{" "}
      <a href={addrUrl(address)} target="_blank" rel="noreferrer" className="font-mono text-xs text-muted hover:text-brand">
        {shortAddr(address)}
      </a>
    </span>
  );
}

export function TxLink({ hash, label = "Ver transacción" }: { hash?: string; label?: string }) {
  if (!hash) return null;
  return (
    <a href={txUrl(hash)} target="_blank" rel="noreferrer" className="text-sm font-medium text-brand hover:underline">
      {label} ↗
    </a>
  );
}

export function ButtonLink({ href, children, variant = "primary" }: { href: string; children: ReactNode; variant?: "primary" | "ghost" }) {
  const cls =
    variant === "primary"
      ? "bg-brand text-white hover:bg-brand-dark"
      : "border border-line bg-white text-ink hover:border-brand";
  return (
    <Link href={href} className={`inline-flex items-center h-10 rounded-[12px] px-4 text-sm font-bold ${cls}`}>
      {children}
    </Link>
  );
}

/** Esqueleto con brillo para cualquier pantalla: título, cifras y una tabla. */
export function Loading({ cards = 3, rows = 6 }: { cards?: number; rows?: number; label?: string }) {
  return (
    <div className="flex flex-col gap-4" role="status" aria-label="Loading">
      <div className={`grid gap-3 ${cards === 4 ? "grid-cols-2 sm:grid-cols-4" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
        {Array.from({ length: cards }, (_, i) => (
          <div key={i} className="grid gap-2.5 rounded-2xl border border-edge bg-white p-5">
            <span className="esq h-3 w-1/2" />
            <span className="esq h-6 w-3/4" />
            <span className="esq h-2 w-full" />
          </div>
        ))}
      </div>
      <div className="grid gap-2.5 rounded-2xl border border-edge bg-white p-5">
        <span className="esq mb-1 h-4 w-40" />
        {Array.from({ length: rows }, (_, i) => <span key={i} className="esq h-9" />)}
      </div>
    </div>
  );
}
