import { Suspense } from "react";

import { DemoPanel } from "@/components/demo-panel";
import { Card, LineBar, Loading } from "@/components/ui";
import { dep, liveChainState } from "@/lib/chain";
import { demoBudget } from "@/lib/demo";
import { en } from "@/lib/en";
import { addrUrl, crcShort, fmtDate, paidAmount, txUrl } from "@/lib/format";

/** The fund rules exactly as they are stored in the contract right now. */
async function FundRules() {
  const s = await liveChainState();
  const b = demoBudget(s);
  if (!b) return <p className="text-sm text-muted">The demo budget is not deployed.</p>;
  const suppliers = Object.values(s.actors).filter((a) => a.role === "Supplier" && a.active);
  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs text-muted">
          {en(s.actors[b.createdBy]?.name)} → {en(s.actors[b.institution]?.name)}
        </p>
        <p className="text-lg font-medium text-ink">{en(b.name)} · {crcShort(b.total)}</p>
        <p className="text-sm text-muted">Can be used until {new Date(b.expiresAt).toLocaleDateString("en-US", { dateStyle: "medium", timeZone: "America/Costa_Rica" })}</p>
      </div>
      <div>
        <p className="mb-2 text-sm font-medium text-ink">What it can be spent on</p>
        <div className="space-y-4">
          {b.lines.map((l) => <LineBar key={l.code} line={l} />)}
        </div>
      </div>
      <div>
        <p className="mb-2 text-sm font-medium text-ink">Who can be paid</p>
        <ul className="flex flex-wrap gap-2 text-sm">
          {suppliers.map((a) => (
            <li key={a.address} className="rounded-full bg-paper px-3 py-1 text-ink ring-1 ring-line">{en(a.name)}</li>
          ))}
        </ul>
      </div>
      <a href={addrUrl(dep.contractId)} target="_blank" rel="noreferrer" className="inline-block text-sm text-brand underline">
        See these rules in the Stellar contract
      </a>
    </div>
  );
}

/** What anyone can check without asking the institution for anything. */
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
        {crcShort(total)} paid from this fund in {count} {count === 1 ? "payment" : "payments"}. Each one has its own transaction.
      </p>
      <ul className="mt-3 divide-y divide-line text-sm">
        {paid.map(({ e, x }) => (
          <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
            <span>
              <span className="text-ink">{x?.description ? en(x.description) : `Expense #${e.ref}`}</span>
              <span className="block text-xs text-muted">
                {en(s.actors[x?.supplier ?? ""]?.name)} · {en(x?.lineCode)} · {fmtDate(e.closedAt)}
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

// Same as the first sprint in the Instawards scope of work.
const NEXT = [
  "Signing from each person's own wallet, no keys on the server",
  "Large payments with two signatures: the funder and the reviewer",
  "Permanent history: the indexer stores every payment in a database",
  "Risk score using SICOP reference prices",
  "Contract security review before moving to mainnet",
];

export default function Home() {
  return (
    <div className="space-y-12">
      <section className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-wider text-brand">The problem</p>
        <h1 className="mt-3 text-4xl font-semibold leading-tight tracking-tight text-ink sm:text-5xl">
          Public money is audited after it is spent.
        </h1>
        <p className="mt-4 text-lg text-muted">
          A fund is transferred for a purpose, but whoever receives it can spend it on something else, pay whoever they like, or charge
          the same invoice twice. The diversion shows up months later, at settlement, when the money is already gone.
        </p>
        <p className="mt-4 text-lg text-ink">
          <span className="font-semibold">Arca</span> moves control from after to before. The fund's rules live in a
          Stellar smart contract: money only leaves if they are met, goes straight to the supplier, and the payment becomes public.
        </p>
        <p className="mt-3 text-sm text-muted">
          Tracking the money is not enough: Arca stops the improper payment before it happens. If a payment breaks a rule, the
          transaction does not exist.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand">1 · The fund's rules</p>
          <div className="mt-3">
            <Suspense fallback={<Loading />}>
              <FundRules />
            </Suspense>
          </div>
        </Card>
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand">2 · Try a payment</p>
          <p className="mb-4 mt-1 text-sm text-muted">
            Here you are the municipality. Pick a payment: every attempt goes for real to the contract on Stellar Testnet.
          </p>
          <DemoPanel />
        </Card>
      </section>

      <section>
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand">3 · The proof is public</p>
          <Suspense fallback={<Loading />}>
            <PublicTrail />
          </Suspense>
        </Card>
      </section>

      <section className="max-w-3xl text-sm text-muted">
        <p className="font-medium text-ink">Next in the first sprint</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {NEXT.map((n) => <li key={n}>{n}</li>)}
        </ul>
      </section>
    </div>
  );
}
