"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { attemptPayment, type DemoResult, type Scenario } from "@/app/demo-actions";
import { en } from "@/lib/en";
import { addrUrl, crcShort, txUrl } from "@/lib/format";

const OPTIONS: { id: Scenario; title: string; detail: string }[] = [
  { id: "valid", title: "Valid payment", detail: "₡2M to an authorized supplier, in its budget line, with a new invoice. It receives ₡1.8M now; 10% is withheld until delivery" },
  { id: "unknown_supplier", title: "Unauthorized supplier", detail: "Send the money to an account nobody registered" },
  { id: "over_budget", title: "Over budget", detail: "Ask for more than the line's balance" },
  { id: "wrong_line", title: "Wrong budget line", detail: "Spend on something the budget does not include" },
  { id: "reused_invoice", title: "Repeated invoice", detail: "Charge the same invoice twice" },
];

export function DemoPanel() {
  const router = useRouter();
  const [active, setActive] = useState<Scenario | null>(null);
  const [result, setResult] = useState<DemoResult>(null);
  const [pending, start] = useTransition();
  const resultRef = useRef<HTMLDivElement>(null);

  // On phones the result sits below the buttons: scroll down to it so it is visible.
  useEffect(() => {
    if (result) resultRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [result]);

  function run(id: Scenario) {
    setActive(id);
    setResult(null);
    start(async () => {
      setResult(await attemptPayment(id));
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-2">
        {OPTIONS.map((o) => (
          <button
            key={o.id}
            onClick={() => run(o.id)}
            disabled={pending}
            className={`flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-left transition disabled:opacity-60 ${
              active === o.id ? "border-brand bg-brand/5" : "border-line bg-white hover:border-brand"
            }`}
          >
            <span>
              <span className={`block font-medium ${o.id === "valid" ? "text-emerald-800" : "text-ink"}`}>{o.title}</span>
              <span className="block text-sm text-muted">{o.detail}</span>
            </span>
            <span className="shrink-0 pt-0.5 text-sm text-brand">Try →</span>
          </button>
        ))}
      </div>

      <div aria-live="polite" ref={resultRef} className="scroll-mb-4">
        {pending && (
          <p className="rounded-lg bg-paper px-4 py-3 text-sm text-muted">
            Sending the attempt to the contract on Stellar Testnet… {active === "valid" && "(three transactions, about 15 seconds)"}
          </p>
        )}

        {result && !result.ok && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-rose-700">Rejected by the contract</p>
            <p className="mt-1 font-medium text-rose-950">{result.rule}</p>
            <p className="mt-1 text-sm text-rose-900">«{result.message}»</p>
            <p className="mt-2 text-sm text-rose-900">
              Not a single colón moved. The rule lives in the contract: no official, and not even this server, can bypass it.
            </p>
          </div>
        )}

        {result?.ok && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Paid · expense #{result.expenseId}</p>
            <p className="mt-1 font-medium text-emerald-950">
              {crcShort(result.paid)} went straight to {en(result.supplier)}
              {result.paid < result.amount && <span className="font-normal"> (of {crcShort(result.amount)} approved)</span>}
            </p>
            <p className="text-sm text-emerald-900">
              The money never went through the institution's account.{" "}
              {result.paid < result.amount && `The contract withholds 10% (${crcShort(result.amount - result.paid)}) until the work is received.`}
            </p>
            <div className="mt-3 grid gap-2 rounded-lg bg-white/70 p-3 text-sm ring-1 ring-emerald-200 sm:grid-cols-2">
              <div>
                <p className="text-xs text-emerald-800">Supplier account on Stellar</p>
                <p className="tabular-nums text-emerald-950">
                  {crcShort(result.balanceBefore)} → <span className="font-semibold">{crcShort(result.balanceAfter)}</span>
                </p>
                <a href={addrUrl(result.supplierAddress)} target="_blank" rel="noreferrer" className="text-xs text-emerald-800 underline">
                  See the balance on the Stellar explorer
                </a>
              </div>
              <div>
                <p className="text-xs text-emerald-800">What it was paid for</p>
                <p className="text-emerald-950">Line {en(result.lineCode)}</p>
                <p className="break-all font-mono text-[11px] text-emerald-800">invoice {result.invoiceHash.slice(0, 16)}…</p>
              </div>
            </div>
            <ol className="mt-3 space-y-1 text-sm">
              {result.steps.map((st, i) => (
                <li key={st.hash} className="flex flex-wrap justify-between gap-2">
                  <span className="text-emerald-950">{i + 1}. {en(st.label)}</span>
                  <a href={txUrl(st.hash)} target="_blank" rel="noreferrer" className="font-mono text-xs text-emerald-800 underline">
                    {st.hash.slice(0, 10)}… on Stellar
                  </a>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </div>
  );
}
