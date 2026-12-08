"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, Suspense, useContext, useEffect, useState, type ReactNode } from "react";

import { pick } from "@/lib/i18n";

import { useLocale } from "./i18n-provider";
import { LocaleToggle } from "./locale-toggle";
import { SiteFooter } from "./site-footer";

/*
 * Estructura de la aplicación, copiada de Vyxa y simplificada:
 * barra lateral blanca (logo, aviso de demo, secciones con etiqueta, pie),
 * barra superior con el título, y en el celular un cajón + pestañas abajo.
 */

type Item = { href: string; labelEs: string; labelEn: string; icon: string };
type Section = { titleEs?: string; titleEn?: string; items: Item[] };

const I = {
  panel: "M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z",
  demo: "M8 5.5v13l10.5-6.5L8 5.5Z",
  budgets: "M4 19h16M7 16V9m5 7V5m5 11v-4",
  review: "M9 12l2 2 4-4M12 3l7.5 3v5.5c0 4.4-3 7.6-7.5 9.5-4.5-1.9-7.5-5.1-7.5-9.5V6L12 3Z",
  muni: "M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6",
  ong: "M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z",
  supplier: "M3 7h13v10H3zM16 10h3.5L21 13v4h-5M7 19.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM17 19.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z",
  menu: "M4 6h16M4 12h16M4 18h16",
  side: "M4 4h16v16H4zM9 4v16",
  home: "M3 11l9-7 9 7M5 9.5V20h14V9.5",
  more: "M5 12h.01M12 12h.01M19 12h.01",
};

const NAV: Section[] = [
  {
    items: [
      { href: "/demo", labelEs: "Probar un pago", labelEn: "Try a payment", icon: I.demo },
      { href: "/panel", labelEs: "Panel", labelEn: "Dashboard", icon: I.panel },
    ],
  },
  {
    titleEs: "Fondos",
    titleEn: "Funds",
    items: [{ href: "/explorar", labelEs: "Presupuestos", labelEn: "Budgets", icon: I.budgets }],
  },
  {
    titleEs: "Pagos",
    titleEn: "Payments",
    items: [
      { href: "/fiscalizador", labelEs: "Revisar pagos", labelEn: "Review payments", icon: I.review },
      { href: "/ejecutor/muni", labelEs: "Municipalidad", labelEn: "Municipality", icon: I.muni },
      { href: "/ejecutor/ong", labelEs: "ONG", labelEn: "NGO", icon: I.ong },
    ],
  },
  {
    titleEs: "Proveedores",
    titleEn: "Suppliers",
    items: [{ href: "/proveedor", labelEs: "Pagos recibidos", labelEn: "Received payments", icon: I.supplier }],
  },
];
const ALL = NAV.flatMap((s) => s.items);
const TABS = ["/demo", "/panel", "/explorar"].map((h) => ALL.find((i) => i.href === h)!);
const RESTO = ALL.filter((i) => !TABS.includes(i));

function Ico({ d, size = 19 }: { d: string; size?: number }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width={size} height={size} className="shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

const isOn = (path: string, href: string) => path === href || path.startsWith(`${href}/`);

/* ───── Estado compartido (contraído / cajón del celular) ───── */

const Ctx = createContext<{ collapsed: boolean; toggle: () => void; drawer: boolean; setDrawer: (v: boolean) => void }>({
  collapsed: false,
  toggle: () => {},
  drawer: false,
  setDrawer: () => {},
});
const KEY = "arca.menu.contraido";

/* ───── Enlaces (leen la ruta: van dentro de Suspense) ───── */

function NavItems({ path }: { path: string | null }) {
  const { locale } = useLocale();
  const { collapsed, setDrawer } = useContext(Ctx);
  return (
    <>
      {NAV.map((s, n) => (
        <div key={n} className={n > 0 ? "mt-4" : ""}>
          {s.titleEs && s.titleEn && (
            <p className={`mb-1 px-3 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-blue/80 ${collapsed ? "md:hidden" : ""}`}>
              {pick(locale, s.titleEs, s.titleEn)}
            </p>
          )}
          <div className="flex flex-col gap-0.5">
            {s.items.map((i) => {
              const on = path !== null && isOn(path, i.href);
              const label = pick(locale, i.labelEs, i.labelEn);
              return (
                <Link
                  key={i.href}
                  href={i.href}
                  title={collapsed ? label : undefined}
                  aria-current={on ? "page" : undefined}
                  onClick={() => setDrawer(false)}
                  className={`group flex h-10 items-center gap-3 rounded-[10px] px-3 text-[14px] font-semibold transition-colors ${
                    collapsed ? "md:justify-center md:px-0" : ""
                  } ${
                    on
                      ? "bg-gradient-to-br from-steel to-accent text-white shadow-[0_8px_16px_-10px_rgba(109,26,54,0.9)]"
                      : "text-ink-blue/75 hover:bg-mist hover:text-ink-blue"
                  }`}
                >
                  <span className={on ? "text-white" : "text-steel"}>
                    <Ico d={i.icon} />
                  </span>
                  <span className={collapsed ? "md:hidden" : ""}>{label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </>
  );
}

function NavLive() {
  return <NavItems path={usePathname()} />;
}

function Title() {
  const { locale } = useLocale();
  const path = usePathname();
  const item = ALL.find((i) => isOn(path, i.href));
  const title = path.startsWith("/explorar/")
    ? pick(locale, "Presupuesto", "Budget")
    : item
      ? pick(locale, item.labelEs, item.labelEn)
      : "Arca";
  return <h1 className="truncate text-xl font-extrabold tracking-[-0.02em] sm:text-[22px]">{title}</h1>;
}

function Tabs() {
  const { locale } = useLocale();
  const path = usePathname();
  const { drawer, setDrawer } = useContext(Ctx);
  const cls = "flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-semibold";
  return (
    <nav
      aria-label={pick(locale, "Navegación principal", "Main navigation")}
      className="fixed inset-x-0 bottom-0 z-40 flex h-16 border-t border-edge bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} className={`${cls} ${isOn(path, t.href) && !drawer ? "text-accent" : "text-slate-blue"}`} onClick={() => setDrawer(false)}>
          <Ico d={t.icon} size={22} />
          {pick(locale, t.labelEs, t.labelEn)}
        </Link>
      ))}
      <button type="button" aria-expanded={drawer} aria-haspopup="menu" className={`${cls} ${drawer || RESTO.some((i) => isOn(path, i.href)) ? "text-accent" : "text-slate-blue"}`} onClick={() => setDrawer(!drawer)}>
        <Ico d={I.more} size={22} />
        {pick(locale, "Más", "More")}
      </button>
    </nav>
  );
}

/** Hoja que sube desde los tres puntos con lo que no cabe en las pestañas. */
function MoreSheet() {
  const { locale } = useLocale();
  const path = usePathname();
  const { drawer, setDrawer } = useContext(Ctx);
  if (!drawer) return null;
  return (
    <div className="md:hidden">
      <div className="modal-fondo !z-40 !bg-black/30 !backdrop-blur-none" onClick={() => setDrawer(false)} />
      <div role="menu" className="hoja fixed inset-x-3 bottom-[calc(4rem+env(safe-area-inset-bottom)+8px)] z-50 rounded-[22px] border border-edge bg-white p-2 shadow-[0_24px_50px_-20px_rgba(43,11,23,0.5)]">
        {RESTO.map((i) => (
          <Link key={i.href} href={i.href} role="menuitem" onClick={() => setDrawer(false)} className={`flex h-12 items-center gap-3 rounded-[14px] px-3.5 text-[15px] font-semibold ${isOn(path, i.href) ? "bg-mist text-accent" : "text-ink-blue/80 active:bg-mist"}`}>
            <span className="text-steel"><Ico d={i.icon} size={20} /></span>
            {pick(locale, i.labelEs, i.labelEn)}
          </Link>
        ))}
        <Link href="/" role="menuitem" onClick={() => setDrawer(false)} className="mt-1 flex h-12 items-center gap-3 border-t border-edge px-3.5 text-[15px] font-semibold text-slate-blue">
          <Ico d={I.home} size={20} />
          {pick(locale, "Página de inicio", "Home page")}
        </Link>
      </div>
    </div>
  );
}

/* ───── Estructura ───── */

export function AppShell({ children, account }: { children: ReactNode; account?: ReactNode }) {
  const { locale } = useLocale();
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(KEY) === "1");
    } catch {}
  }, []);

  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawer(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawer]);

  const toggle = () =>
    setCollapsed((c) => {
      try {
        localStorage.setItem(KEY, c ? "0" : "1");
      } catch {}
      return !c;
    });

  const homeLabel = pick(locale, "Ir a la página de inicio", "Go to home page");
  const toggleMenuLabel = pick(locale, "Contraer o expandir el menú", "Collapse or expand menu");

  return (
    <Ctx.Provider value={{ collapsed, toggle, drawer, setDrawer }}>
      <div className="flex min-h-dvh bg-mist font-display text-ink-blue">
        {/* Barra lateral: fija en escritorio, cajón en el celular */}
        <aside
          className={`hidden flex-col border-r border-edge bg-white transition-[width] duration-200 md:sticky md:top-0 md:flex md:h-dvh ${collapsed ? "md:w-[72px]" : "md:w-[248px]"}`}
        >
          <div className={`flex flex-col gap-3 px-4 pb-3 pt-5 ${collapsed ? "md:items-center md:px-2" : ""}`}>
            <Link href="/panel" className="flex items-center" aria-label={pick(locale, "Arca, panel", "Arca, dashboard")}>
              <Image src="/img/logo-negro.png" alt="Arca" width={791} height={215} priority className={`h-9 w-auto ${collapsed ? "md:h-5" : ""}`} />
            </Link>
            <div className={`rounded-[10px] bg-mist px-3 py-2 ${collapsed ? "md:hidden" : ""}`}>
              <b className="block text-[13px]">{pick(locale, "Versión de demostración", "Demo version")}</b>
              <small className="text-[11.5px] text-slate-blue">
                {pick(locale, "Instituciones y montos ficticios", "Fictional institutions and amounts")}
              </small>
            </div>
          </div>

          <nav aria-label={pick(locale, "Menú principal", "Main menu")} className={`min-h-0 flex-1 overflow-y-auto px-2.5 pb-3 ${collapsed ? "md:px-2" : ""}`}>
            <Suspense fallback={<NavItems path={null} />}>
              <NavLive />
            </Suspense>
          </nav>

          <div className={`flex items-center gap-2.5 border-t border-edge px-3 py-2.5 ${collapsed ? "md:flex-col md:px-2" : ""}`}>
            <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-sky/60 text-[12px] font-extrabold text-accent">AR</span>
            <div className={`min-w-0 flex-1 ${collapsed ? "md:hidden" : ""}`}>
              <b className="block truncate text-[13px]">{pick(locale, "Equipo Arca", "Arca Team")}</b>
              <small className="block truncate text-[11.5px] text-slate-blue">Demo · Pura Vida Hackathon</small>
            </div>
            <Link href="/" title={homeLabel} aria-label={homeLabel} className="grid size-9 shrink-0 place-items-center rounded-[10px] border border-edge text-slate-blue hover:bg-mist hover:text-accent">
              <Ico d={I.home} size={17} />
            </Link>
          </div>
        </aside>

        {/* Contenido */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-edge bg-white/90 px-4 backdrop-blur sm:px-7">
            <button
              type="button"
              onClick={toggle}
              aria-label={toggleMenuLabel}
              title={toggleMenuLabel}
              className="hidden size-9 place-items-center rounded-[10px] text-slate-blue hover:bg-mist hover:text-accent md:grid"
            >
              <Ico d={I.side} size={20} />
            </button>
            <Suspense fallback={<span />}>
              <Title />
            </Suspense>
            <span className="flex-1" />
            <LocaleToggle />
            <span className="inline-flex h-8 items-center gap-2 rounded-full bg-emerald-50 px-3 text-[12.5px] font-bold text-emerald-700">
              <i className="size-2 animate-pulse rounded-full bg-emerald-500" />
              {pick(locale, "En vivo", "Live")}
            </span>
            {account}
          </header>
          <main className="flex-1 px-4 pb-10 pt-6 sm:px-7"><div className="mx-auto max-w-6xl">{children}</div></main>
          <SiteFooter className="pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-10" />
        </div>

        <Suspense fallback={null}>
          <Tabs />
          <MoreSheet />
        </Suspense>
      </div>
    </Ctx.Provider>
  );
}
