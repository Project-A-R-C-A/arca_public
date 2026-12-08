"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import { verifyDocument, type VerifyResult } from "@/app/actions";
import { sha256Hex } from "@/components/action-forms";
import { useLocale } from "@/components/i18n-provider";
import { crcShort, fmtDate, STATUS_LABEL, txUrl } from "@/lib/format";
import { pick } from "@/lib/i18n";

const STATUS_EN: Record<string, string> = {
  Requested: "Pending",
  Approved: "Approved",
  Rejected: "Rejected",
  Executed: "Paid 90%",
  Delivered: "Delivered",
  Withheld: "Retention withheld",
  Draft: "Draft",
  Closed: "Closed",
};

/** Calcula la huella del archivo en el navegador (el archivo nunca sale de la computadora) y la busca en el contrato. */
export function VerifyForm() {
  const { locale } = useLocale();
  const [name, setName] = useState("");
  const [result, setResult] = useState<VerifyResult>(null);
  const [pending, start] = useTransition();

  async function onFile(file: File | undefined) {
    if (!file) return;
    setName(file.name);
    setResult(null);
    const hash = await sha256Hex(await file.arrayBuffer());
    start(async () => setResult(await verifyDocument(hash)));
  }

  return (
    <div className="space-y-4">
      <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line bg-white px-6 py-10 text-center hover:border-brand">
        <span className="font-medium text-ink">
          {pick(locale, "Elija la factura o el acta (PDF o imagen)", "Choose the invoice or delivery receipt (PDF or image)")}
        </span>
        <span className="mt-1 text-sm text-muted">
          {pick(
            locale,
            "El archivo no se sube: solo calculamos su huella SHA-256 y la buscamos en Stellar.",
            "The file is not uploaded: we only compute its SHA-256 fingerprint and look it up on Stellar.",
          )}
        </span>
        <input type="file" accept=".pdf,image/*" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
      </label>

      {pending && (
        <p className="text-sm text-muted">
          {pick(locale, `Buscando la huella de ${name} en el contrato…`, `Looking up the fingerprint of ${name} on the contract…`)}
        </p>
      )}

      {result && !result.found && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm">
          <p className="font-semibold text-rose-900">
            {pick(locale, "No coincide con ningún pago registrado", "Does not match any recorded payment")}
          </p>
          <p className="mt-1 text-rose-900">
            {pick(
              locale,
              `${name} no es la factura ni el acta de ningún gasto de este contrato. Si alguien dice que lo es, el documento fue modificado o nunca se presentó.`,
              `${name} is neither the invoice nor the delivery receipt for any expense in this contract. If someone claims it is, the document was altered or never submitted.`,
            )}
          </p>
          <p className="mt-2 break-all font-mono text-xs text-rose-800">{result.hash}</p>
        </div>
      )}

      {result?.found && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm">
          <p className="font-semibold text-emerald-900">
            {result.kind === "acta"
              ? pick(
                  locale,
                  `Coincide: es el acta de recepción del gasto #${result.expenseId}`,
                  `Match: this is the delivery receipt for expense #${result.expenseId}`,
                )
              : pick(
                  locale,
                  `Coincide: es la factura original del gasto #${result.expenseId}`,
                  `Match: this is the original invoice for expense #${result.expenseId}`,
                )}
          </p>
          <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1 text-emerald-950 sm:grid-cols-2">
            <div>
              <dt className="inline text-emerald-800">{pick(locale, "Concepto: ", "Description: ")}</dt>
              <dd className="inline">{result.description}</dd>
            </div>
            <div>
              <dt className="inline text-emerald-800">{pick(locale, "Monto: ", "Amount: ")}</dt>
              <dd className="inline">{crcShort(result.amount)}</dd>
            </div>
            <div>
              <dt className="inline text-emerald-800">{pick(locale, "Pagó: ", "Paid by: ")}</dt>
              <dd className="inline">{result.institution}</dd>
            </div>
            <div>
              <dt className="inline text-emerald-800">{pick(locale, "Proveedor: ", "Supplier: ")}</dt>
              <dd className="inline">
                {result.supplier}
                {result.supplierId && pick(locale, ` · céd. ${result.supplierId}`, ` · ID ${result.supplierId}`)}
              </dd>
            </div>
            <div>
              <dt className="inline text-emerald-800">{pick(locale, "Estado: ", "Status: ")}</dt>
              <dd className="inline">
                {locale === "en" ? (STATUS_EN[result.status] ?? result.status) : (STATUS_LABEL[result.status] ?? result.status)}
              </dd>
            </div>
            {result.at && (
              <div>
                <dt className="inline text-emerald-800">{pick(locale, "Registrado: ", "Recorded: ")}</dt>
                <dd className="inline">{fmtDate(result.at)}</dd>
              </div>
            )}
          </dl>
          <div className="mt-3 flex flex-wrap gap-4">
            <Link href={`/explorar/${result.budgetId}`} className="font-medium text-emerald-900 underline">
              {pick(locale, `Ver presupuesto #${result.budgetId}`, `View budget #${result.budgetId}`)}
            </Link>
            {result.txHash && (
              <a href={txUrl(result.txHash)} target="_blank" rel="noreferrer" className="font-medium text-emerald-900 underline">
                {pick(locale, "Ver la transacción en Stellar", "View transaction on Stellar")}
              </a>
            )}
          </div>
          <p className="mt-2 break-all font-mono text-xs text-emerald-800">{result.hash}</p>
        </div>
      )}
    </div>
  );
}
