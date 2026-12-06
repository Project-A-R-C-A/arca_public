"use client";

import Image from "next/image";
import { useEffect, useState, type CSSProperties } from "react";

const LANDING_NAV = [
  { href: "#problema", label: "El problema" },
  { href: "#para-quien", label: "Para quién" },
  { href: "#como-funciona", label: "Cómo funciona" },
  { href: "#demo", label: "Demo" },
  { href: "#preguntas", label: "Preguntas" },
]

/** Menú de la landing: barra fija a todo el ancho, de esquinas rectas, que se vuelve blanca al bajar. */
export function LandingNav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header className="pointer-events-none sticky top-0 z-50 -mb-[4.75rem] px-3 pt-3">
      <div
        className={`nav-in pointer-events-auto mx-auto max-w-6xl rounded-2xl border transition-[background-color,border-color,box-shadow] duration-300 ${
          scrolled || open
            ? "border-edge bg-white/95 shadow-[0_14px_40px_-22px_rgba(43,11,23,0.55)] backdrop-blur-md"
            : "border-white/15 bg-white/[0.94] shadow-[0_14px_40px_-24px_rgba(0,0,0,0.6)] backdrop-blur-md"
        }`}
      >
        <div className="flex h-16 items-center justify-between gap-6 px-4 sm:px-5">
          <a href="#top" aria-label="Arca, ir al inicio" className="flex shrink-0 items-center">
            <Image src="/img/logo-negro.png" alt="Arca" width={791} height={215} priority className="h-8 w-auto" />
          </a>

          <nav aria-label="Secciones" className="hidden items-center gap-1 md:flex">
            {LANDING_NAV.map((n, i) => (
              <a
                key={n.href}
                href={n.href}
                style={{ "--i": i } as CSSProperties}
                className="nav-link px-3 py-2 font-display text-[15px] font-semibold text-ink-blue/75 transition-colors hover:text-accent"
              >
                {n.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <a href="/panel" className="hidden px-2 py-2 font-display text-[15px] font-semibold text-ink-blue/75 transition-colors hover:text-accent lg:inline">
              Entrar a la demo
            </a>
            <a href="#contacto" data-pilot className="c-btn btn-premium hidden items-center px-5 py-2.5 font-display text-sm font-semibold text-white sm:inline-flex">
              Quiero un piloto
            </a>
            <button type="button" aria-label="Menú" aria-expanded={open} onClick={() => setOpen(!open)} className="relative size-10 md:hidden">
              <span className={`absolute left-2.5 right-2.5 h-0.5 bg-ink-blue transition-transform ${open ? "top-5 rotate-45" : "top-4"}`} />
              <span className={`absolute left-2.5 right-2.5 h-0.5 bg-ink-blue transition-transform ${open ? "top-5 -rotate-45" : "top-6"}`} />
            </button>
          </div>
        </div>

        {open && (
          <nav aria-label="Secciones" className="border-t border-edge px-4 pb-3 md:hidden" onClick={() => setOpen(false)}>
            {LANDING_NAV.map((n) => (
              <a key={n.href} href={n.href} className="block border-b border-edge py-3.5 font-display text-lg font-semibold last:border-b-0">
                {n.label}
              </a>
            ))}
            <a href="/panel" className="c-btn mt-3 flex justify-center border border-edge py-3 font-display font-semibold">
              Entrar a la demo
            </a>
            <a href="#contacto" data-pilot className="c-btn btn-premium mt-2 flex justify-center py-3 font-display font-semibold text-white">
              Quiero un piloto
            </a>
          </nav>
        )}
      </div>
    </header>
  );
}
