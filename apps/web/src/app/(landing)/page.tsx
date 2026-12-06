import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";

import { LiveDemo } from "@/components/landing/live-demo";
import { PaymentFlow } from "@/components/landing/payment-flow";
import { Reveal } from "@/components/landing/reveal";
import { RotatingText } from "@/components/landing/rotating-text";
import CountUp from "@/components/reactbits/CountUp";

/** Franja a todo el ancho de la pantalla, aunque el layout limite el contenido. */
function Band({ id, className = "bg-white", children }: { id?: string; className?: string; children: ReactNode }) {
  return (
    <section id={id} className={`relative left-1/2 w-screen -translate-x-1/2 scroll-mt-16 ${className}`}>
      <div className="mx-auto max-w-6xl px-4 py-20 sm:py-28">{children}</div>
    </section>
  );
}

/** Etiqueta corta sobre el titular. */
function Pre({ children }: { children: ReactNode }) {
  return (
    <p className="inline-flex items-center rounded-full border border-edge bg-white px-3 py-1.5 text-sm font-semibold text-slate-blue">
      {children}
    </p>
  );
}

/** Titular grande. */
function H2({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <h2 className={`mt-5 text-4xl font-extrabold leading-[1.05] tracking-[-0.035em] sm:text-5xl ${className}`}>
      {children}.
    </h2>
  );
}

function Check({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className={`size-5 shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="m5 10.5 3.2 3.2L15 7" />
    </svg>
  );
}

function Cross({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className={`size-5 shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <path d="M6 6l8 8M14 6l-8 8" />
    </svg>
  );
}

const btnPrimary =
  "btn-premium inline-flex items-center rounded-xl px-6 py-3.5 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const HEADLINE = "El dinero público se pierde antes de llegar a la obra. Nosotros lo bloqueamos";
const PHRASES = ["el mismo día.", "antes de pagar.", "al instante."];

const PAINS = [
  { title: "La auditoría llega tarde", text: "Revisa meses después, cuando el dinero ya salió." },
  { title: "El gasto cambia de fin", text: "Un presupuesto para calles termina pagando otra cosa." },
  { title: "Nadie lo puede ver", text: "La ciudadanía no sabe a dónde fue cada colón." },
];

const STEPS = [
  { photo: "planos", alt: "Plano de un puente", title: "Se aprueba el presupuesto", text: "Para un fin específico, como reparar calles." },
  { photo: "alcaldia", alt: "Fachada de una alcaldía", title: "Se pide un pago", text: "La institución elige proveedor y partida." },
  { photo: "pavimentando", alt: "Obreros pavimentando una calle", title: "La regla decide si sale", text: "Si cumple, se paga. Si no, se bloquea." },
];

const RULES = [
  "Hay saldo en la partida",
  "El proveedor está autorizado",
  "El presupuesto está vigente",
  "La factura no se usó antes",
  "Si el riesgo es alto, una persona lo justifica por escrito",
];

const COMPARE = [
  { topic: "Cuándo se revisa", old: "Meses después", arca: "Antes de pagar" },
  { topic: "Si el pago no cumple", old: "Se paga igual", arca: "Se bloquea" },
  { topic: "Quién lo puede ver", old: "Solo auditores", arca: "Cualquier persona" },
  { topic: "Dónde queda el registro", old: "Papeles y Excel", arca: "En Stellar, sin poder borrarse" },
];

const PUBLIC_LIST = [
  { what: "Asfaltado de la calle principal", who: "Constructora Río Claro", amount: "₡18 000 000" },
  { what: "Bacheo del barrio norte", who: "Asfaltos del Valle", amount: "₡12 000 000" },
  { what: "Cunetas y alcantarillado", who: "Constructora Río Claro", amount: "₡9 000 000" },
];

const FAQ = [
  { q: "¿Hay que saber de blockchain para usarlo?", a: "No. Quien pide, aprueba o revisa un pago usa pantallas normales. La cadena trabaja por detrás." },
  { q: "¿La IA aprueba o rechaza pagos?", a: "No. La IA solo marca lo que conviene revisar. Las reglas obligatorias las hace cumplir el contrato y lo dudoso lo decide una persona." },
  { q: "¿Para quién es Arca?", a: "Para quien entrega dinero con un fin: gobiernos locales, fondos de cooperación, ONG y fundaciones, y entes que transfieren fondos." },
  { q: "¿Ya funciona?", a: "Sí, en Stellar Testnet y con un colón de prueba. El contrato tiene 15 pruebas automáticas y la demo recorre el ciclo completo." },
];

export default function Home() {
  return (
    <div className="-my-10 font-display text-ink-blue">
      {/* ───── Hero ───── */}
      <section id="top" className="relative left-1/2 w-screen -translate-x-1/2 overflow-hidden bg-mist">
        <div aria-hidden className="grid-bg pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-5xl px-4 pb-14 pt-20 text-center sm:pt-28">
          <div className="rise" style={{ "--i": 0 } as CSSProperties}>
            <Pre>Para presupuestos públicos y fondos de cooperación</Pre>
          </div>
          <h1 className="mt-7 text-[2.6rem] font-extrabold leading-[1.02] tracking-[-0.045em] sm:text-7xl" aria-label={`${HEADLINE} ${PHRASES[0]}`}>
            {HEADLINE.split(" ").map((w, n) => (
              <span key={n} aria-hidden>
                <span className="word" style={{ "--i": n + 1 } as CSSProperties}>{w}</span>{" "}
              </span>
            ))}
            <span className="block text-steel">
              <RotatingText phrases={PHRASES} />
            </span>
          </h1>
          <p className="rise mx-auto mt-7 max-w-xl text-lg leading-relaxed text-slate-blue sm:text-xl" style={{ "--i": 16 } as CSSProperties}>
            Arca pone reglas en blockchain a cada colón. Si un pago no cumple el fin aprobado, no sale.
          </p>
          <div className="rise mt-9 flex flex-wrap justify-center gap-3" style={{ "--i": 18 } as CSSProperties}>
            <a href="#demo" className={btnPrimary}>Ver la demo</a>
            <a href="#como-funciona" className="inline-flex items-center rounded-xl border border-edge bg-white px-6 py-3.5 font-semibold hover:border-accent">
              Cómo funciona
            </a>
          </div>
        </div>
        <div className="relative mx-auto max-w-6xl px-4 pb-20 sm:pb-28">
          <PaymentFlow className="" />
        </div>
      </section>

      {/* ───── El problema: foto + dolores ───── */}
      <Band id="problema">
        <div className="grid items-center gap-14 lg:grid-cols-2">
          <Reveal className="relative">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem]">
              <Image src="/fotos/bacheo.jpg" alt="Cuadrilla reparando una calle" fill sizes="(min-width: 1024px) 540px, 100vw" className="object-cover saturate-[0.7]" />
            </div>
            <div className="absolute -bottom-6 right-4 rounded-2xl bg-navy px-5 py-4 text-white shadow-[0_24px_50px_-20px_rgba(10,25,49,0.8)] sm:right-8">
              <p className="text-4xl font-extrabold tracking-tight">
                <CountUp from={0} to={33} duration={2.2} suffix="%" />
              </p>
              <p className="mt-1 max-w-[13rem] text-sm text-white/70">de lo invertido en obra pública se pierde en el camino. FMI.</p>
            </div>
          </Reveal>
          <div>
            <Reveal>
              <Pre>¿Te suena?</Pre>
              <H2>El dinero se pierde en el camino</H2>
            </Reveal>
            <div className="mt-8 space-y-3">
              {PAINS.map((p, i) => (
                <Reveal key={p.title} delay={i + 1} className="rounded-2xl border border-edge bg-mist px-5 py-4">
                  <p className="text-lg font-bold">{p.title}</p>
                  <p className="mt-0.5 text-slate-blue">{p.text}</p>
                </Reveal>
              ))}
            </div>
            <Reveal delay={4} className="mt-6 border-l-2 border-accent pl-4">
              <p className="text-lg font-semibold">Arca lo frena antes de que el dinero salga.</p>
            </Reveal>
          </div>
        </div>
      </Band>

      {/* ───── Cómo funciona: tres fotos ───── */}
      <Band id="como-funciona" className="bg-mist">
        <Reveal className="text-center">
          <Pre>Cómo funciona</Pre>
          <H2>Tres pasos, sin enredos</H2>
        </Reveal>
        <ol className="mt-14 grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <Reveal delay={i}>
                <div className="relative aspect-[4/3] overflow-hidden rounded-[1.75rem]">
                  <Image src={`/fotos/${s.photo}.jpg`} alt={s.alt} fill sizes="(min-width: 768px) 360px, 100vw" className="photo object-cover saturate-[0.7]" />
                  <span className="absolute left-4 top-4 rounded-full bg-white px-3 py-1 text-sm font-bold text-accent shadow">Paso {i + 1}</span>
                </div>
                <p className="mt-5 text-xl font-bold">{s.title}</p>
                <p className="mt-1 text-slate-blue">{s.text}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </Band>

      {/* ───── Las reglas: foto con tarjeta encima + checks ───── */}
      <Band>
        <div className="grid items-center gap-14 lg:grid-cols-2">
          <div className="lg:order-2">
            <Reveal className="relative">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem]">
                <Image src="/fotos/obras.jpg" alt="Obra vial con puente" fill sizes="(min-width: 1024px) 540px, 100vw" className="object-cover saturate-[0.7]" />
              </div>
              <div className="absolute -bottom-8 left-4 w-72 rounded-2xl border border-edge bg-white p-4 shadow-[0_24px_50px_-24px_rgba(10,25,49,0.6)] sm:left-8">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-bold">Solicitud #14</span>
                  <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">Bloqueada</span>
                </div>
                <div className="mt-3 flex justify-between text-sm">
                  <span className="text-slate-blue">Eventos y Banquetes Aurora</span>
                  <b className="tabular-nums">₡6,5 M</b>
                </div>
                <p className="mt-3 flex items-center gap-2 border-t border-edge pt-3 text-sm font-semibold text-red-700">
                  <Cross /> Proveedor no autorizado
                </p>
              </div>
            </Reveal>
          </div>
          <div className="lg:order-1">
            <Reveal>
              <Pre>Reglas en Stellar</Pre>
              <H2>Ningún pago sale sin cumplir</H2>
              <p className="mt-5 max-w-md text-lg text-slate-blue">El contrato revisa cada solicitud antes de pagar. La IA avisa; una persona decide.</p>
            </Reveal>
            <ul className="mt-8 space-y-3">
              {RULES.map((r, i) => (
                <li key={r}>
                  <Reveal delay={i + 1} className="flex items-start gap-3 text-lg">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent text-white">
                      <Check className="size-4" />
                    </span>
                    {r}
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Band>

      {/* ───── Demo ───── */}
      <Band id="demo" className="bg-mist">
        <Reveal className="text-center">
          <Pre>Demo en vivo</Pre>
          <H2>Probalo vos</H2>
          <p className="mx-auto mt-4 max-w-md text-lg text-slate-blue">Simulá pagos y mirá cuáles cumplen la regla.</p>
        </Reveal>
        <Reveal delay={1} className="mx-auto mt-12 max-w-3xl">
          <LiveDemo />
          <p className="mt-3 text-center text-sm text-slate-blue">Proveedores ficticios.</p>
        </Reveal>
      </Band>

      {/* ───── Por qué Arca: comparación ───── */}
      <Band id="diferente">
        <Reveal className="text-center">
          <Pre>Por qué Arca</Pre>
          <H2>No es otra auditoría</H2>
        </Reveal>
        <Reveal delay={1} className="mx-auto mt-12 max-w-4xl overflow-hidden rounded-[1.75rem] border border-edge">
          <div className="grid grid-cols-2 items-center bg-mist px-5 py-4 text-sm font-semibold text-slate-blue sm:grid-cols-3 sm:px-8">
            <span className="hidden sm:block" />
            <span>Lo de siempre</span>
            <span>
              <Image src="/img/logo-negro.png" alt="Arca" width={791} height={215} className="h-6 w-auto" />
            </span>
          </div>
          {COMPARE.map((c) => (
            <div key={c.topic} className="grid grid-cols-2 items-center gap-x-3 gap-y-2 border-t border-edge px-5 py-5 sm:grid-cols-3 sm:px-8">
              <span className="col-span-2 font-bold sm:col-span-1">{c.topic}</span>
              <span className="flex items-center gap-2 text-slate-blue">
                <Cross className="text-slate-blue/60" />
                {c.old}
              </span>
              <span className="flex items-center gap-2 font-semibold text-accent">
                <Check className="text-steel" />
                {c.arca}
              </span>
            </div>
          ))}
        </Reveal>
      </Band>

      {/* ───── Vista ciudadana: frase + foto ───── */}
      <Band className="bg-mist">
        <Reveal className="grid items-center gap-10 overflow-hidden rounded-[2rem] bg-white lg:grid-cols-2">
          <div className="relative aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[28rem]">
            <Image src="/fotos/ministerio.jpg" alt="Edificio de un ministerio de obras públicas" fill sizes="(min-width: 1024px) 560px, 100vw" className="object-cover saturate-[0.7]" />
          </div>
          <div className="p-8 sm:p-12 lg:pl-2">
            <Pre>Vista ciudadana</Pre>
            <H2 className="sm:text-4xl">Cualquiera puede seguir el dinero</H2>
            <p className="mt-4 text-slate-blue">Sin registrarse y sin saber de blockchain.</p>
            <ul className="mt-6 divide-y divide-edge">
              {PUBLIC_LIST.map((p) => (
                <li key={p.what} className="flex items-baseline justify-between gap-4 py-3">
                  <span>
                    <span className="block font-bold">{p.what}</span>
                    <span className="text-sm text-slate-blue">{p.who}</span>
                  </span>
                  <span className="font-bold tabular-nums">{p.amount}</span>
                </li>
              ))}
            </ul>
            <a href="/explorar" className={`${btnPrimary} mt-6`}>Abrir el explorador</a>
          </div>
        </Reveal>
      </Band>

      {/* ───── Preguntas ───── */}
      <Band id="preguntas">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <Reveal>
            <Pre>Preguntas</Pre>
            <H2>Lo que nos preguntan</H2>
          </Reveal>
          <Reveal delay={1} className="faq divide-y divide-edge border-y border-edge">
            {FAQ.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex items-center justify-between gap-6 text-lg font-bold">
                  {f.q}
                  <span aria-hidden className="plus grid size-8 shrink-0 place-items-center rounded-full bg-mist text-xl leading-none text-accent">+</span>
                </summary>
                <p className="mt-3 max-w-xl text-slate-blue">{f.a}</p>
              </details>
            ))}
          </Reveal>
        </div>
      </Band>

      {/* ───── Cierre: tarjeta azul + logo gigante ───── */}
      <Band>
        <Reveal className="relative overflow-hidden rounded-[2rem] bg-navy px-6 py-16 text-center text-white sm:py-24">
          <h2 className="relative mx-auto max-w-2xl text-4xl font-extrabold leading-[1.05] tracking-[-0.035em] sm:text-6xl">
            Cada colón, con su destino escrito.
          </h2>
          <p className="relative mx-auto mt-6 max-w-lg text-lg text-white/75">
            Validamos el problema con la Contraloría General de la República y lo construimos sobre Stellar.
          </p>
          <div className="relative mt-9 flex flex-wrap justify-center gap-3">
            <a href="#demo" className="inline-flex items-center rounded-xl bg-white px-6 py-3.5 font-semibold text-navy hover:bg-mist">
              Probar la demo
            </a>
            <a href="https://github.com/Project-A-R-C-A/arca_public" target="_blank" rel="noreferrer" className="inline-flex items-center rounded-xl border border-white/30 px-6 py-3.5 font-semibold hover:bg-white/10">
              Ver el código
            </a>
          </div>
        </Reveal>
        <div aria-hidden className="mt-20 select-none opacity-[0.07]">
          <Image src="/img/logo-negro.png" alt="" width={791} height={215} className="h-auto w-full" />
        </div>
      </Band>
    </div>
  );
}
