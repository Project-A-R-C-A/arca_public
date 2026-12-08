"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import { verifyDocument, type VerifyResult } from "@/app/actions";
import { sha256Hex } from "@/components/action-forms";
import { crcShort, fmtDate, STATUS_LABEL, txUrl } from "@/lib/format";

/** Calcula la huella del archivo en el navegador (el archivo nunca sale de la computadora) y la busca en el contrato. */
export function VerifyForm() {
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
        <span className="font-medium text-ink">Elegí la factura o el acta (PDF o imagen)</span>
        <span className="mt-1 text-sm text-muted">El archivo no se sube: solo calculamos su huella SHA-256 y la buscamos en Stellar.</span>
        <input type="file" accept=".pdf,image/*" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
      </label>

      {pending && <p className="text-sm text-muted">Buscando la huella de {name} en el contrato…</p>}

      {result && !result.found && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm">
          <p className="font-semibold text-rose-900">No coincide con ningún pago registrado</p>
          <p className="mt-1 text-rose-900">
            {name} no es la factura ni el acta de ningún gasto de este contrato. Si alguien dice que lo es, el documento fue
            modificado o nunca se presentó.
          </p>
          <p className="mt-2 break-all font-mono text-xs text-rose-800">{result.hash}</p>
        </div>
      )}

      {result?.found && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm">
          <p className="font-semibold text-emerald-900">
            Coincide: es {result.kind === "acta" ? "el acta de recepción" : "la factura original"} del gasto #{result.expenseId}
          </p>
          <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1 text-emerald-950 sm:grid-cols-2">
            <div><dt className="inline text-emerald-800">Concepto: </dt><dd className="inline">{result.description}</dd></div>
            <div><dt className="inline text-emerald-800">Monto: </dt><dd className="inline">{crcShort(result.amount)}</dd></div>
            <div><dt className="inline text-emerald-800">Pagó: </dt><dd className="inline">{result.institution}</dd></div>
            <div>
              <dt className="inline text-emerald-800">Proveedor: </dt>
              <dd className="inline">{result.supplier}{result.supplierId && ` · céd. ${result.supplierId}`}</dd>
            </div>
            <div><dt className="inline text-emerald-800">Estado: </dt><dd className="inline">{STATUS_LABEL[result.status] ?? result.status}</dd></div>
            {result.at && <div><dt className="inline text-emerald-800">Registrado: </dt><dd className="inline">{fmtDate(result.at)}</dd></div>}
          </dl>
          <div className="mt-3 flex flex-wrap gap-4">
            <Link href={`/explorar/${result.budgetId}`} className="font-medium text-emerald-900 underline">
              Ver presupuesto #{result.budgetId}
            </Link>
            {result.txHash && (
              <a href={txUrl(result.txHash)} target="_blank" rel="noreferrer" className="font-medium text-emerald-900 underline">
                Ver la transacción en Stellar
              </a>
            )}
          </div>
          <p className="mt-2 break-all font-mono text-xs text-emerald-800">{result.hash}</p>
        </div>
      )}
    </div>
  );
}
