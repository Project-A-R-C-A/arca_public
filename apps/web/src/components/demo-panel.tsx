"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { attemptPayment, type DemoResult, type Scenario } from "@/app/demo-actions";
import { useLocale } from "@/components/i18n-provider";
import { addrUrl, crcShort, txUrl } from "@/lib/format";
import { pick } from "@/lib/i18n";

const OPTIONS: { id: Scenario; titleEs: string; titleEn: string; detailEs: string; detailEn: string }[] = [
  {
    id: "valid",
    titleEs: "Pago correcto",
    titleEn: "Valid payment",
    detailEs: "₡2M a un proveedor autorizado, en su partida y con factura nueva. Recibe ₡1,8M ahora; el 10 % queda retenido hasta la entrega",
    detailEn: "₡2M to an authorized supplier, under its budget line and with a new invoice. Receives ₡1.8M now; 10% is retained until delivery",
  },
  {
    id: "unknown_supplier",
    titleEs: "Proveedor no autorizado",
    titleEn: "Unauthorized supplier",
    detailEs: "Mandar el dinero a una cuenta que nadie registró",
    detailEn: "Send funds to an unregistered account",
  },
  {
    id: "over_budget",
    titleEs: "Más de lo asignado",
    titleEn: "Over budget",
    detailEs: "Pedir más que el saldo de la partida",
    detailEn: "Request more than the budget line's remaining balance",
  },
  {
    id: "wrong_line",
    titleEs: "Otra partida",
    titleEn: "Wrong budget line",
    detailEs: "Gastar en algo que el presupuesto no incluye",
    detailEn: "Spend on an item not included in the budget",
  },
  {
    id: "reused_invoice",
    titleEs: "Factura repetida",
    titleEn: "Duplicate invoice",
    detailEs: "Cobrar dos veces la misma factura",
    detailEn: "Bill the same invoice twice",
  },
];

export function DemoPanel() {
  const { locale } = useLocale();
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
              <span className={`block font-medium ${o.id === "valid" ? "text-emerald-800" : "text-ink"}`}>
                {pick(locale, o.titleEs, o.titleEn)}
              </span>
              <span className="block text-sm text-muted">{pick(locale, o.detailEs, o.detailEn)}</span>
            </span>
            <span className="shrink-0 pt-0.5 text-sm text-brand">{pick(locale, "Intentar →", "Try →")}</span>
          </button>
        ))}
      </div>

      <div aria-live="polite" ref={resultRef} className="scroll-mb-4">
        {pending && (
          <p className="rounded-lg bg-paper px-4 py-3 text-sm text-muted">
            {pick(locale, "Enviando el intento al contrato en Stellar Testnet…", "Sending attempt to the contract on Stellar Testnet…")}{" "}
            {active === "valid" &&
              pick(locale, "(son tres transacciones, unos 15 segundos)", "(three transactions, about 15 seconds)")}
          </p>
        )}

        {result && !result.ok && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-rose-700">
              {pick(locale, "Rechazado por el contrato", "Rejected by contract")}
            </p>
            <p className="mt-1 font-medium text-rose-950">{result.rule}</p>
            <p className="mt-1 text-sm text-rose-900">{pick(locale, `«${result.message}»`, `"${result.message}"`)}</p>
            <p className="mt-2 text-sm text-rose-900">
              {pick(
                locale,
                "No se movió ni un colón. La regla está en el contrato: ningún funcionario ni este servidor la pueden saltar.",
                "Not a single colón moved. The rule lives in the contract: no official and not even this server can bypass it.",
              )}
            </p>
          </div>
        )}

        {result?.ok && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              {pick(locale, `Pagado · gasto #${result.expenseId}`, `Paid · expense #${result.expenseId}`)}
            </p>
            <p className="mt-1 font-medium text-emerald-950">
              {pick(
                locale,
                `${crcShort(result.paid)} llegaron directo a ${result.supplier}`,
                `${crcShort(result.paid)} went straight to ${result.supplier}`,
              )}
              {result.paid < result.amount && (
                <span className="font-normal">
                  {" "}
                  {pick(locale, `(de ${crcShort(result.amount)} aprobados)`, `(of ${crcShort(result.amount)} approved)`)}
                </span>
              )}
            </p>
            <p className="text-sm text-emerald-900">
              {pick(
                locale,
                "El dinero no pasó por la cuenta de la institución.",
                "The money never passed through the institution's account.",
              )}{" "}
              {result.paid < result.amount &&
                pick(
                  locale,
                  `El contrato retiene el 10 % (${crcShort(result.amount - result.paid)}) hasta que se reciba la obra.`,
                  `The contract retains 10% (${crcShort(result.amount - result.paid)}) until delivery is confirmed.`,
                )}
            </p>
            <div className="mt-3 grid gap-2 rounded-lg bg-white/70 p-3 text-sm ring-1 ring-emerald-200 sm:grid-cols-2">
              <div>
                <p className="text-xs text-emerald-800">
                  {pick(locale, "Cuenta del proveedor en Stellar", "Supplier's Stellar account")}
                </p>
                <p className="tabular-nums text-emerald-950">
                  {crcShort(result.balanceBefore)} → <span className="font-semibold">{crcShort(result.balanceAfter)}</span>
                </p>
                <a href={addrUrl(result.supplierAddress)} target="_blank" rel="noreferrer" className="text-xs text-emerald-800 underline">
                  {pick(locale, "Ver el saldo en el explorador de Stellar", "View balance on Stellar Explorer")}
                </a>
              </div>
              <div>
                <p className="text-xs text-emerald-800">{pick(locale, "Para qué se pagó", "Payment purpose")}</p>
                <p className="text-emerald-950">
                  {pick(locale, "Partida", "Budget line")} {result.lineCode}
                </p>
                <p className="break-all font-mono text-[11px] text-emerald-800">
                  {pick(locale, "factura", "invoice")} {result.invoiceHash.slice(0, 16)}…
                </p>
              </div>
            </div>
            <ol className="mt-3 space-y-1 text-sm">
              {result.steps.map((st, i) => (
                <li key={st.hash} className="flex flex-wrap justify-between gap-2">
                  <span className="text-emerald-950">{i + 1}. {st.label}</span>
                  <a href={txUrl(st.hash)} target="_blank" rel="noreferrer" className="font-mono text-xs text-emerald-800 underline">
                    {st.hash.slice(0, 10)}… {pick(locale, "en Stellar", "on Stellar")}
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
