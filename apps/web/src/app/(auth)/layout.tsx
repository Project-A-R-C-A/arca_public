import Image from "next/image";
import Link from "next/link";

import { LocaleToggle } from "@/components/locale-toggle";
import { SiteFooter } from "@/components/site-footer";
import { T } from "@/components/t";

/*
 * Login and signup layout, ported from Sego's auth screens: a form card next to
 * a showcase panel with three steps. Colors and fields use Arca's system.
 */

const STEPS = [
  {
    n: "01",
    titleEs: "Cada colón con su fin",
    titleEn: "Every colón has a purpose",
    textEs: "El dinero queda atado a una partida, un plazo y proveedores autorizados.",
    textEn: "Funds are bound to a budget line, a deadline, and authorized suppliers.",
  },
  {
    n: "02",
    titleEs: "Una persona decide",
    titleEn: "A person decides",
    textEs: "La IA marca el riesgo; quien revisa aprueba o rechaza y deja su nota.",
    textEn: "AI flags the risk; the reviewer approves or rejects and leaves their note.",
  },
  {
    n: "03",
    titleEs: "Pago verificable",
    titleEn: "Verifiable payment",
    textEs: "Sale del contrato al proveedor y cualquiera lo comprueba en Stellar.",
    textEn: "Sent from the contract to the supplier, and anyone can verify it on Stellar.",
  },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-mist font-display text-ink">
      <main className="relative flex flex-1 items-center justify-center p-2.5 sm:p-4">
      <div className="fixed right-4 top-4 z-30 sm:right-6 sm:top-6">
        <LocaleToggle variant="ghost" />
      </div>
      <div className="grid w-full max-w-[1200px] grid-cols-1 gap-3 sm:gap-4 lg:min-h-[680px] lg:grid-cols-[0.96fr_1.04fr]">
        <div className="flex flex-col overflow-hidden rounded-[26px] border border-edge bg-white shadow-sm">
          <div className="relative h-28 shrink-0 overflow-hidden bg-gradient-to-br from-accent via-steel to-rose lg:hidden">
            <Link href="/" className="absolute bottom-4 left-6 text-xl font-extrabold tracking-[-0.03em] text-white">
              Arca
            </Link>
          </div>
          <div className="flex flex-1 flex-col px-6 py-8 sm:px-9 lg:justify-center lg:py-14">
            <div className="mx-auto w-full max-w-[420px]">
              <Link href="/" className="mb-8 hidden w-fit lg:block" aria-label="Arca">
                <Image src="/img/logo-negro.png" alt="Arca" width={791} height={215} priority className="h-8 w-auto" />
              </Link>
              {children}
            </div>
          </div>
        </div>

        <aside className="relative hidden flex-col justify-between overflow-hidden rounded-[26px] bg-gradient-to-br from-ink via-accent to-steel p-9 text-white lg:flex">
          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-rose/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-sky/20 blur-3xl" />
          <p className="relative text-xl font-extrabold tracking-[-0.03em]">Arca</p>
          <div className="relative space-y-6">
            <h2 className="max-w-md text-4xl font-extrabold leading-[0.98] tracking-[-0.04em] xl:text-[48px]">
              <T
                es={
                  <>
                    Presupuestos que
                    <br />
                    no se pierden de vista
                  </>
                }
                en={
                  <>
                    Budgets that
                    <br />
                    never leave your sight
                  </>
                }
              />
            </h2>
            <ol className="grid gap-2.5">
              {STEPS.map((s) => (
                <li key={s.n} className="flex items-start gap-3 rounded-2xl bg-white/90 px-4 py-3 text-ink shadow-[0_18px_40px_-28px_rgba(43,11,23,0.6)]">
                  <span className="mt-0.5 text-xs font-bold text-accent">{s.n}</span>
                  <span className="text-sm leading-snug">
                    <b className="block font-bold">
                      <T es={s.titleEs} en={s.titleEn} />
                    </b>
                    <span className="text-muted">
                      <T es={s.textEs} en={s.textEn} />
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
      </main>
      <SiteFooter />
    </div>
  );
}
