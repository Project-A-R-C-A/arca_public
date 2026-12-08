"use client";

import { useLocale } from "@/components/i18n-provider";
import { pick } from "@/lib/i18n";

/**
 * Animación del producto: un pago que cumple la regla llega a la obra; otro
 * choca con la regla y rebota. Todo en CSS (ver .flow-* en globals.css).
 */
export function PaymentFlow({ className = "mt-20" }: { className?: string }) {
  const { locale } = useLocale();
  return (
    <div
      className={`relative mx-auto max-w-4xl ${className}`}
      role="img"
      aria-label={pick(
        locale,
        "Un pago que cumple la regla llega a la obra. Un pago de un proveedor no autorizado es bloqueado y regresa.",
        "A compliant payment reaches the project. A payment to an unauthorized supplier is blocked and returned.",
      )}
    >
      <div className="c-card card-soft relative overflow-hidden bg-white p-5 text-ink-blue shadow-[0_50px_100px_-40px_rgba(0,0,0,0.75)] sm:p-10">
        <div className="grid grid-cols-[4.75rem_1fr_4.75rem] items-center gap-2 sm:grid-cols-[8.5rem_1fr_8.5rem] sm:gap-4">
          <div className="c-card-sm border border-edge bg-mist p-2 text-center sm:p-3 sm:text-left">
            <p className="text-xs text-slate-blue">{pick(locale, "Presupuesto", "Budget")}</p>
            <p className="mt-1 text-sm font-bold tabular-nums sm:text-base">{pick(locale, "₡100 M", "₡100M")}</p>
            <p className="hidden text-xs text-slate-blue sm:block">{pick(locale, "para reparar calles", "for road repairs")}</p>
          </div>

          <div className="relative h-24 sm:h-28">
            <span aria-hidden className="absolute inset-x-0 top-1/2 border-t border-dashed border-steel/50" />
            <div aria-hidden className="absolute inset-y-0 left-1/2 w-14 -translate-x-1/2 sm:w-16">
              <span className="absolute inset-0 c-tick border border-steel/40 bg-gradient-to-b from-sky/40 to-mist" />
              <span className="flow-glow-ok c-tick absolute inset-0" />
              <span className="flow-glow-no c-tick absolute inset-0" />
              <svg viewBox="0 0 24 24" className="absolute left-1/2 top-1/2 size-7 -translate-x-1/2 -translate-y-1/2 text-accent" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
                <path d="M12 3 4.5 6v5.5c0 4.4 3 7.6 7.5 9.5 4.5-1.9 7.5-5.1 7.5-9.5V6L12 3Z" />
                <path d="m9 12 2.2 2.2L15.5 10" />
              </svg>
            </div>
            <span aria-hidden className="flow-coin flow-coin-ok">₡</span>
            <span aria-hidden className="flow-coin flow-coin-no">₡</span>
          </div>

          <div className="c-card-sm border border-edge bg-mist p-2 text-center sm:p-3 sm:text-left">
            <p className="text-xs text-slate-blue">{pick(locale, "Obra", "Project")}</p>
            <p className="mt-1 text-sm font-bold sm:text-base">{pick(locale, "Calle principal", "Main street")}</p>
            <p className="hidden text-xs text-slate-blue sm:block">{pick(locale, "solo recibe pagos que cumplen", "only receives compliant payments")}</p>
          </div>
        </div>

        <div className="relative mt-5 h-7 text-center text-sm font-semibold" aria-hidden>
          <span className="flow-tag flow-tag-ok absolute inset-x-0 text-emerald-700">
            {pick(locale, "✓ Aprobado, cumple la regla", "✓ Approved, meets all rules")}
          </span>
          <span className="flow-tag flow-tag-no absolute inset-x-0 text-red-700">
            {pick(locale, "✕ Bloqueado y registrado en público", "✕ Blocked and logged publicly")}
          </span>
        </div>
      </div>
    </div>
  );
}
