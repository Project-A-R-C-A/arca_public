"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type CSSProperties } from "react";

const APP_NAV = [
  { href: "/explorar", label: "Explorador público" },
  { href: "/fiscalizador", label: "Fiscalizador" },
  { href: "/ejecutor/muni", label: "Municipalidad" },
  { href: "/ejecutor/ong", label: "ONG" },
  { href: "/proveedor", label: "Proveedor" },
];

const LANDING_NAV = [
  { href: "#problema", label: "El problema" },
  { href: "#como-funciona", label: "Cómo funciona" },
  { href: "#demo", label: "Demo" },
  { href: "#diferente", label: "Por qué Arca" },
  { href: "#preguntas", label: "Preguntas" },
]

/** Menú de la landing: barra fija a todo el ancho, de esquinas rectas, que se vuelve blanca al bajar. */
function LandingNav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header
      className={`nav-in sticky top-0 z-50 border-b transition-[background-color,border-color,box-shadow] duration-300 ${
        scrolled || open
          ? "border-edge bg-white/90 shadow-[0_10px_30px_-22px_rgba(15,27,45,0.45)] backdrop-blur-md"
          : "border-edge bg-white"
      }`}
    >
      <div
        className={`mx-auto flex max-w-6xl items-center justify-between gap-6 px-4 transition-[height] duration-300 ${
          scrolled ? "h-14" : "h-[4.5rem]"
        }`}
      >
        <a href="#top" aria-label="Arca, ir al inicio" className="flex shrink-0 items-center">
          <Image
            src="/img/logo-negro.png"
            alt="Arca"
            width={791}
            height={215}
            priority
            className={`w-auto transition-[height] duration-300 ${scrolled ? "h-7" : "h-9"}`}
          />
        </a>

        <nav aria-label="Secciones" className="hidden items-center gap-1 md:flex">
          {LANDING_NAV.map((n, i) => (
            <a
              key={n.href}
              href={n.href}
              style={{ "--i": i } as CSSProperties}
              className={`nav-link px-3 py-2 font-display text-[15px] font-semibold transition-colors text-ink-blue/80 hover:text-accent`}
            >
              {n.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <a
            href="#demo"
            className={`hidden items-center px-5 py-2.5 font-display text-sm font-semibold sm:inline-flex btn-premium text-white`}
            style={{ borderRadius: "0.5rem" }}
          >
            Probar la demo
          </a>
          <button
            type="button"
            aria-label="Menú"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className="relative size-10 md:hidden"
          >
            <span className={`absolute left-2.5 right-2.5 h-0.5 transition-transform bg-ink-blue ${open ? "top-5 rotate-45" : "top-4"}`} />
            <span className={`absolute left-2.5 right-2.5 h-0.5 transition-transform bg-ink-blue ${open ? "top-5 -rotate-45" : "top-6"}`} />
          </button>
        </div>
      </div>

      {open && (
        <nav aria-label="Secciones" className="border-t border-edge bg-white md:hidden" onClick={() => setOpen(false)}>
          <div className="mx-auto flex max-w-6xl flex-col px-4 py-2">
            {LANDING_NAV.map((n) => (
              <a key={n.href} href={n.href} className="border-b border-edge py-3.5 font-display text-lg font-semibold last:border-b-0">
                {n.label}
              </a>
            ))}
            <a href="#demo" className="btn-premium my-3 inline-flex justify-center py-3 font-display font-semibold text-white" style={{ borderRadius: "0.5rem" }}>
              Probar la demo
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}

function AppNav() {
  return (
    <header className="border-b border-line bg-white">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/" className="mr-4 flex items-center" aria-label="Arca, inicio">
          <Image src="/img/logo-negro.png" alt="Arca" width={791} height={215} className="h-7 w-auto" priority />
        </Link>
        {APP_NAV.map((n) => (
          <Link key={n.href} href={n.href} className="text-sm text-muted hover:text-brand">
            {n.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

export function SiteHeader() {
  return usePathname() === "/" ? <LandingNav /> : <AppNav />;
}
