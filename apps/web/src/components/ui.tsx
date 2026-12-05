import Link from "next/link";
import type { ReactNode } from "react";

import { STATUS_LABEL, addrUrl, crcShort, pct, shortAddr, txUrl } from "@/lib/format";
import type { Actor, Line } from "@/lib/types";

export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <header className="mb-8">
      {eyebrow && <p className="text-xs font-semibold uppercase tracking-wider text-brand">{eyebrow}</p>}
      <h1 className="mt-1 text-3xl font-semibold tracking-tight text-ink">{title}</h1>
      {children && <div className="mt-2 max-w-3xl text-muted">{children}</div>}
    </header>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-xl border border-line bg-white p-5 ${className}`}>{children}</section>;
}

export function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-ink">{value}</p>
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
  const label = score >= 70 ? "alto" : score >= 40 ? "medio" : "bajo";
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
        <span className="font-medium text-ink">{line.code}</span>
        <span className="tabular-nums text-muted">
          {crcShort(line.available)} disponibles de {crcShort(line.allocated)}
        </span>
      </div>
      <div className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-zinc-100">
        <div className="bg-brand" style={{ width: `${spent}%` }} title={`Pagado: ${crcShort(line.spent)}`} />
        <div className="bg-amber-400" style={{ width: `${committed}%` }} title={`Reservado: ${crcShort(line.committed)}`} />
      </div>
      <div className="mt-1 flex gap-4 text-xs text-muted">
        <span>Pagado {crcShort(line.spent)}</span>
        <span>Reservado {crcShort(line.committed)}</span>
      </div>
    </div>
  );
}

export function ActorName({ actor, address }: { actor?: Actor; address: string }) {
  return (
    <span>
      <span className="text-ink">{actor?.name ?? shortAddr(address)}</span>{" "}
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
    <Link href={href} className={`inline-flex items-center rounded-lg px-4 py-2 text-sm font-medium ${cls}`}>
      {children}
    </Link>
  );
}

export function Loading({ label = "Leyendo Stellar Testnet…" }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 py-12 text-muted">
      <span className="size-3 animate-pulse rounded-full bg-brand" />
      {label}
    </div>
  );
}
