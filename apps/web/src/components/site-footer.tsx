import Image from "next/image";
import Link from "next/link";

import { T } from "@/components/t";
import { CONTACT_EMAIL } from "@/lib/contact";

const linkClass =
  "inline-flex items-center gap-1.5 text-[13px] font-medium text-muted transition-colors hover:text-accent";

export function SiteFooter({ className = "" }: { className?: string }) {
  return (
    <footer className={`border-t border-edge bg-white px-4 py-10 font-display text-ink sm:px-7 ${className}`}>
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          {/* Marca */}
          <div className="space-y-3">
            <Link href="/" className="inline-flex items-center" aria-label="Arca">
              <Image src="/img/logo-negro.png" alt="Arca" width={791} height={215} className="h-6 w-auto" />
            </Link>
            <p className="max-w-xs text-[13px] leading-relaxed text-muted">
              <T
                es="Presupuestos programables sobre Stellar. Cada colón atado a un fin, un plazo y proveedores autorizados."
                en="Programmable budgets on Stellar. Every colón bound to a purpose, deadline, and authorized suppliers."
              />
            </p>
            <a href={`mailto:${CONTACT_EMAIL}`} className="inline-block text-[13px] font-semibold text-accent hover:underline">
              {CONTACT_EMAIL}
            </a>
          </div>

          {/* Plataforma */}
          <div>
            <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-blue/80">
              <T es="Plataforma" en="Platform" />
            </p>
            <ul className="space-y-2">
              <li>
                <Link href="/" className={linkClass}>
                  <T es="Inicio" en="Home" />
                </Link>
              </li>
              <li>
                <Link href="/panel" className={linkClass}>
                  <T es="Panel" en="Dashboard" />
                </Link>
              </li>
              <li>
                <Link href="/demo" className={linkClass}>
                  <T es="Probar un pago" en="Try a payment" />
                </Link>
              </li>
              <li>
                <Link href="/explorar" className={linkClass}>
                  <T es="Presupuestos" en="Budgets" />
                </Link>
              </li>
            </ul>
          </div>

          {/* Transparencia */}
          <div>
            <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-blue/80">
              <T es="Transparencia" en="Transparency" />
            </p>
            <ul className="space-y-2">
              <li>
                <Link href="/verificar" className={linkClass}>
                  <T es="Verificar pago" en="Verify payment" />
                </Link>
              </li>
              <li>
                <Link href="/reportes" className={linkClass}>
                  <T es="Reportes" en="Reports" />
                </Link>
              </li>
              <li>
                <Link href="/vision" className={linkClass}>
                  <T es="Visión" en="Vision" />
                </Link>
              </li>
              <li>
                <a href="/benchmarks.pdf" target="_blank" rel="noopener noreferrer" className={linkClass}>
                  <T es="Ver benchmarks" en="View benchmarks" />
                  <span className="rounded bg-mist px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent">
                    PDF
                  </span>
                </a>
              </li>
            </ul>
          </div>

          {/* Roles */}
          <div>
            <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-blue/80">
              <T es="Vistas" en="Views" />
            </p>
            <ul className="space-y-2">
              <li>
                <Link href="/fiscalizador" className={linkClass}>
                  <T es="Revisar pagos" en="Review payments" />
                </Link>
              </li>
              <li>
                <Link href="/ejecutor/muni" className={linkClass}>
                  <T es="Municipalidad" en="Municipality" />
                </Link>
              </li>
              <li>
                <Link href="/ejecutor/ong" className={linkClass}>
                  <T es="ONG" en="NGO" />
                </Link>
              </li>
              <li>
                <Link href="/proveedor" className={linkClass}>
                  <T es="Proveedores" en="Suppliers" />
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-edge pt-5 text-xs text-muted sm:flex-row">
          <p>
            <T
              es="Arca · Hecho en Costa Rica · Pura Vida Hackathon 2026"
              en="Arca · Made in Costa Rica · Pura Vida Hackathon 2026"
            />
          </p>
          <p>
            <T
              es="Versión de demostración · datos ficticios"
              en="Demo version · fictional data"
            />
          </p>
        </div>
      </div>
    </footer>
  );
}
