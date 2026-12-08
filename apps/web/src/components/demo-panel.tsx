"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { attemptPayment, type DemoResult, type Scenario } from "@/app/demo-actions";
import { addrUrl, crcShort, txUrl } from "@/lib/format";

const OPTIONS: { id: Scenario; title: string; detail: string }[] = [
  { id: "valid", title: "Pago correcto", detail: "₡2M a un proveedor autorizado, en su partida y con factura nueva. Recibe ₡1,8M ahora; el 10 % queda retenido hasta la entrega" },
  { id: "unknown_supplier", title: "Proveedor no autorizado", detail: "Mandar el dinero a una cuenta que nadie registró" },
  { id: "over_budget", title: "Más de lo asignado", detail: "Pedir más que el saldo de la partida" },
  { id: "wrong_line", title: "Otra partida", detail: "Gastar en algo que el presupuesto no incluye" },
  { id: "reused_invoice", title: "Factura repetida", detail: "Cobrar dos veces la misma factura" },
];

export function DemoPanel() {
  const router = useRouter();
  const [active, setActive] = useState<Scenario | null>(null);
  const [result, setResult] = useState<DemoResult>(null);
  const [pending, start] = useTransition();
  const resultRef = useRef<HTMLDivElement>(null);

  // En el celular el resultado queda debajo de los botones: bajamos hasta él para que se vea.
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
            <span className="shrink-0 pt-0.5 text-sm text-brand">Intentar →</span>
          </button>
        ))}
      </div>

      <div aria-live="polite" ref={resultRef} className="scroll-mb-4">
        {pending && (
          <p className="rounded-lg bg-paper px-4 py-3 text-sm text-muted">
            Enviando el intento al contrato en Stellar Testnet… {active === "valid" && "(son tres transacciones, unos 15 segundos)"}
          </p>
        )}

        {result && !result.ok && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-rose-700">Rechazado por el contrato</p>
            <p className="mt-1 font-medium text-rose-950">{result.rule}</p>
            <p className="mt-1 text-sm text-rose-900">«{result.message}»</p>
            <p className="mt-2 text-sm text-rose-900">
              No se movió ni un colón. La regla está en el contrato: ningún funcionario ni este servidor la pueden saltar.
            </p>
          </div>
        )}

        {result?.ok && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Pagado · gasto #{result.expenseId}</p>
            <p className="mt-1 font-medium text-emerald-950">
              {crcShort(result.paid)} llegaron directo a {result.supplier}
              {result.paid < result.amount && <span className="font-normal"> (de {crcShort(result.amount)} aprobados)</span>}
            </p>
            <p className="text-sm text-emerald-900">
              El dinero no pasó por la cuenta de la institución.{" "}
              {result.paid < result.amount && `El contrato retiene el 10 % (${crcShort(result.amount - result.paid)}) hasta que se reciba la obra.`}
            </p>
            <div className="mt-3 grid gap-2 rounded-lg bg-white/70 p-3 text-sm ring-1 ring-emerald-200 sm:grid-cols-2">
              <div>
                <p className="text-xs text-emerald-800">Cuenta del proveedor en Stellar</p>
                <p className="tabular-nums text-emerald-950">
                  {crcShort(result.balanceBefore)} → <span className="font-semibold">{crcShort(result.balanceAfter)}</span>
                </p>
                <a href={addrUrl(result.supplierAddress)} target="_blank" rel="noreferrer" className="text-xs text-emerald-800 underline">
                  Ver el saldo en el explorador de Stellar
                </a>
              </div>
              <div>
                <p className="text-xs text-emerald-800">Para qué se pagó</p>
                <p className="text-emerald-950">Partida {result.lineCode}</p>
                <p className="break-all font-mono text-[11px] text-emerald-800">factura {result.invoiceHash.slice(0, 16)}…</p>
              </div>
            </div>
            <ol className="mt-3 space-y-1 text-sm">
              {result.steps.map((st, i) => (
                <li key={st.hash} className="flex flex-wrap justify-between gap-2">
                  <span className="text-emerald-950">{i + 1}. {st.label}</span>
                  <a href={txUrl(st.hash)} target="_blank" rel="noreferrer" className="font-mono text-xs text-emerald-800 underline">
                    {st.hash.slice(0, 10)}… en Stellar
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
