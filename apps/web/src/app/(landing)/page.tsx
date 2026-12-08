import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import { LiveDemo } from "@/components/landing/live-demo";
import { PilotModal } from "@/components/landing/pilot-modal";
import { Reveal } from "@/components/landing/reveal";
import { RotatingText } from "@/components/landing/rotating-text";
import { Arch } from "@/components/landing/shapes";
import CountUp from "@/components/reactbits/CountUp";
import { CONTACT_EMAIL } from "@/lib/contact";

/* ───────────── Piezas ───────────── */

/**
 * Sección a todo el ancho. Con `panel`, el contenido va dentro de un panel
 * tintado con esquinas asimétricas (como los bloques de Plaxp).
 */
function Band({ id, panel = false, children }: { id?: string; panel?: boolean; children: ReactNode }) {
  return (
    <section id={id} className="relative left-1/2 w-screen -translate-x-1/2 scroll-mt-24 bg-white">
      {panel ? (
        <div className="mx-3 py-3 sm:mx-6">
          <div className="c-section relative mx-auto max-w-[84rem] overflow-hidden bg-mist">
            <div className="relative mx-auto max-w-6xl px-5 py-20 sm:py-28">{children}</div>
          </div>
        </div>
      ) : (
        <div className="relative mx-auto max-w-6xl px-5 py-20 sm:py-28">{children}</div>
      )}
    </section>
  );
}

/** Etiqueta corta sobre el titular. */
function Pre({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return (
    <p className={`text-sm font-bold uppercase tracking-[0.16em] ${light ? "text-rose" : "text-steel"}`}>{children}</p>
  );
}

/** Titular grande que cierra con un punto del color de la marca. */
function H2({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <h2 className={`mt-4 text-4xl font-extrabold leading-[1.04] tracking-[-0.035em] sm:text-[3.25rem] ${className}`}>
      {children}
      <span className="text-steel">.</span>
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

function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className={`size-4 shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 10h12M11 5l5 5-5 5" />
    </svg>
  );
}

/** Viñeta cuadrada con esquina asimétrica (reemplaza los círculos). */
function Tick({ tone = "ok" }: { tone?: "ok" | "warn" }) {
  return (
    <span className={`c-tick grid size-7 shrink-0 place-items-center text-white ${tone === "ok" ? "bg-accent" : "bg-steel"}`}>
      <Check className="size-4" />
    </span>
  );
}

/** Íconos de línea para "Para quién es". */
const ICONS: Record<string, ReactNode> = {
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z" />
    </>
  ),
  heart: <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z" />,
  building: (
    <>
      <path d="M3 21h18M5 21V10l7-5 7 5v11" />
      <path d="M9 21v-6h6v6M9 11h.01M15 11h.01" />
    </>
  ),
  flow: (
    <>
      <path d="M4 7h11l-3-3M20 17H9l3 3" />
    </>
  ),
};

function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {ICONS[name]}
    </svg>
  );
}

/** Botón principal envuelto en un halo, como el CTA de Plaxp. */
function HaloButton({ href, children, pilot = false, light = false }: { href: string; children: ReactNode; pilot?: boolean; light?: boolean }) {
  return (
    <span className={`halo ${light ? "halo-light" : ""}`}>
      <a
        href={href}
        data-pilot={pilot ? "" : undefined}
        className={`c-btn inline-flex items-center gap-2.5 px-6 py-3.5 font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-steel ${
          light ? "bg-white text-accent hover:bg-mist" : "btn-premium btn-glow text-white"
        }`}
      >
        {children}
        <Arrow />
      </a>
    </span>
  );
}

/* ───────────── Contenido ───────────── */

const HEADLINE = "Solo se paga lo aprobado. Si algo se desvía, lo frenamos";
const PHRASES = ["antes de pagar.", "en el momento.", "sin excepciones."];

const PAINS = [
  { title: "La auditoría llega tarde", text: "Revisa meses después, cuando el dinero ya salió." },
  { title: "El gasto cambia de fin", text: "Un presupuesto para calles termina pagando otra cosa." },
  { title: "Nadie lo puede ver", text: "Quien entrega el dinero se entera por un informe, y la ciudadanía ni eso." },
];

const AUDIENCE: { who: string; text: string; icon: keyof typeof ICONS }[] = [
  { who: "Cooperación internacional", text: "Mirá en tiempo real cómo se usa cada donación, sin esperar el informe final.", icon: "globe" },
  { who: "ONG y fundaciones", text: "Demostrales a tus donantes que el dinero se usó como se prometió.", icon: "heart" },
  { who: "Gobiernos locales", text: "Ejecutá transferencias con fines específicos con menos trabajo de liquidación.", icon: "building" },
  { who: "Entes que transfieren fondos", text: "Supervisá en un solo lugar lo que giraste a cientos de entidades.", icon: "flow" },
];

const STEPS = [
  { photo: "planos", alt: "Plano de un puente", title: "Se aprueba el presupuesto", text: "Para un fin específico, con un plazo y proveedores autorizados." },
  { photo: "alcaldia", alt: "Fachada de una alcaldía", title: "Se pide un pago", text: "La institución elige proveedor y partida, y adjunta la factura." },
  { photo: "pavimentando", alt: "Obreros pavimentando una calle", title: "La regla decide si sale", text: "Si cumple, se paga. Si no, se bloquea y queda el registro." },
];

const RULES = [
  "Hay saldo en la partida",
  "El proveedor está autorizado",
  "El presupuesto está vigente",
  "La factura no se usó antes",
  "Si el riesgo es alto, una persona lo justifica por escrito",
];

const ALERTS = [
  "Precios muy por encima de lo normal",
  "Compras partidas en pedazos para esquivar controles",
  "Un solo proveedor que se lleva casi todo",
  "Facturas casi idénticas",
];

const COMPARE = [
  { topic: "Cuándo se revisa", old: "Meses después", arca: "Antes de pagar" },
  { topic: "Si el pago no cumple", old: "Se paga igual", arca: "Se bloquea" },
  { topic: "Quién lo puede ver", old: "Solo auditores", arca: "Cualquier persona" },
  { topic: "Dónde queda el registro", old: "Papeles y Excel", arca: "Público y sin poder borrarse" },
];

const PUBLIC_LIST = [
  { what: "Asfaltado de la calle principal", who: "Constructora Río Claro", amount: "₡18 000 000" },
  { what: "Bacheo del barrio norte", who: "Asfaltos del Valle", amount: "₡12 000 000" },
  { what: "Cunetas y alcantarillado", who: "Constructora Río Claro", amount: "₡9 000 000" },
];

const FAQ = [
  { q: "¿Hay que saber de tecnología para usarlo?", a: "No. Quien pide, aprueba o revisa un pago usa pantallas normales, como cualquier sistema de gestión." },
  { q: "¿La IA aprueba o rechaza pagos?", a: "No. La IA solo avisa qué conviene revisar. Las reglas obligatorias se cumplen solas y lo dudoso lo decide una persona, que deja su justificación por escrito." },
  { q: "¿Para quién es Arca?", a: "Para quien entrega dinero con un fin: fondos de cooperación, ONG y fundaciones, gobiernos locales y entes que transfieren fondos." },
  { q: "¿Ya funciona?", a: "Sí. Hay una versión de prueba, con datos ficticios, que recorre todo el ciclo: presupuesto, solicitud, revisión y pago." },
  { q: "¿Cómo empezamos?", a: "Con un piloto: un fondo o programa, sus proveedores y una persona que revise. Escribinos y lo armamos juntos." },
];

export default function Home() {
  return (
    <div className="-my-10 font-display text-ink-blue">
      <PilotModal />

      {/* ───── Hero oscuro ───── */}
      <section id="top" className="hero-dark relative left-1/2 w-screen -translate-x-1/2 overflow-hidden text-white">
        <div aria-hidden className="grid-bg-dark pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-5xl px-5 pb-16 pt-36 text-center sm:pt-44">
          <div className="rise" style={{ "--i": 0 } as CSSProperties}>
            <Pre light>Para fondos públicos, de cooperación y de fundaciones</Pre>
          </div>
          <h1 className="mt-6 text-[2.6rem] font-extrabold leading-[1.02] tracking-[-0.045em] sm:text-7xl" aria-label={`${HEADLINE} ${PHRASES[0]}`}>
            {HEADLINE.split(" ").map((w, n) => (
              <span key={n} aria-hidden>
                <span className="word" style={{ "--i": n + 1 } as CSSProperties}>{w}</span>{" "}
              </span>
            ))}
            <span className="block text-rose">
              <RotatingText phrases={PHRASES} />
            </span>
          </h1>
          <p className="rise mx-auto mt-7 max-w-xl text-lg leading-relaxed text-white/70 sm:text-xl" style={{ "--i": 16 } as CSSProperties}>
            Arca ata cada colón a un fin, un plazo y proveedores autorizados. Quien entrega los fondos ve en tiempo real cómo se usan.
          </p>
          <div className="rise mt-10 flex flex-wrap items-center justify-center gap-4" style={{ "--i": 18 } as CSSProperties}>
            <HaloButton href="#contacto" pilot>Quiero un piloto</HaloButton>
            <Link href="/demo" className="c-btn inline-flex items-center gap-2 border border-white/20 px-6 py-3.5 font-semibold text-white/90 transition hover:border-white/50 hover:text-white">
              Entrar a la demo <Arrow />
            </Link>
          </div>
        </div>
        <div className="relative mx-auto max-w-6xl px-5 pb-20 sm:pb-28">
          {/* Captura real de la demo, como una ventana del navegador */}
          <Link href="/panel" className="rise group block" aria-label="Entrar a la demo: panel de Arca">
            <div className="c-card overflow-hidden border border-white/15 bg-white/10 p-2 shadow-[0_50px_100px_-40px_rgba(0,0,0,0.85)] backdrop-blur sm:p-3">
              <div className="flex items-center gap-2 px-2 pb-2 sm:pb-3">
                <i className="size-2.5 rounded-full bg-white/25" />
                <i className="size-2.5 rounded-full bg-white/25" />
                <i className="size-2.5 rounded-full bg-white/25" />
                <span className="mx-auto hidden rounded-full bg-white/10 px-4 py-1 text-xs text-white/60 sm:block">arca · panel</span>
              </div>
              <div className="relative overflow-hidden rounded-[14px] sm:rounded-[20px]">
                <Image src="/img/demo-panel.webp" alt="Panel de Arca: lo pagado, lo libre y lo que pide revisión" width={2880} height={1400} sizes="(min-width: 1152px) 1100px, 100vw" priority className="block h-auto w-full transition duration-500 group-hover:scale-[1.01]" />
                <span className="c-btn absolute bottom-4 right-4 inline-flex items-center gap-2 bg-accent px-4 py-2.5 text-sm font-semibold text-white opacity-0 shadow-lg transition group-hover:opacity-100 sm:bottom-6 sm:right-6">
                  Entrar a la demo <Arrow />
                </span>
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* ───── Video de 30 segundos ───── */}
      <Band id="video">
        <Reveal className="text-center">
          <Pre>En 30 segundos</Pre>
          <H2>Mirá cómo Arca frena un pago indebido</H2>
          <p className="mx-auto mt-5 max-w-md text-lg text-slate-blue">Capturas reales de la demo en Stellar Testnet. Video en inglés.</p>
        </Reveal>
        <Reveal delay={1} className="mx-auto mt-12 max-w-4xl">
          <div className="c-card overflow-hidden border border-edge bg-ink-blue p-3 shadow-[0_40px_90px_-50px_rgba(43,11,23,0.7)]">
            <video controls playsInline preload="metadata" poster="/video/arca-demo-poster.jpg" className="block aspect-video w-full rounded-[0.5rem_2.25rem_0.5rem_0.5rem] bg-black sm:rounded-[0.75rem_4rem_0.75rem_0.75rem]">
              <source src="/video/arca-demo.mp4" type="video/mp4" />
            </video>
          </div>
        </Reveal>
      </Band>

      {/* ───── El problema ───── */}
      <Band id="problema">
        <div className="grid items-center gap-14 lg:grid-cols-2">
          <Reveal className="relative">
            <div className="c-card tint relative aspect-[4/5] overflow-hidden">
              <Image src="/fotos/bacheo.jpg" alt="Cuadrilla reparando una calle" fill sizes="(min-width: 1024px) 540px, 100vw" className="object-cover" />
            </div>
            <div className="c-card-sm absolute -bottom-6 right-4 bg-navy px-6 py-5 text-white shadow-[0_24px_50px_-20px_rgba(43,11,23,0.8)] sm:right-8">
              <p className="text-4xl font-extrabold tracking-tight">
                <CountUp from={0} to={30} duration={2.2} prefix="≈ " suffix="%" />
              </p>
              <p className="mt-1 max-w-[13rem] text-sm text-white/70">de la inversión pública se pierde por ineficiencias, según el FMI.</p>
            </div>
          </Reveal>
          <div>
            <Reveal>
              <Pre>¿Te suena?</Pre>
              <H2>El dinero se desvía en el camino</H2>
            </Reveal>
            <div className="mt-8 space-y-3">
              {PAINS.map((p, i) => (
                <Reveal key={p.title} delay={i + 1} className="c-card-sm border border-edge bg-mist px-6 py-5">
                  <p className="text-lg font-bold">{p.title}</p>
                  <p className="mt-0.5 text-slate-blue">{p.text}</p>
                </Reveal>
              ))}
            </div>
            <Reveal delay={4} className="mt-6 border-l-[3px] border-steel pl-4">
              <p className="text-lg font-semibold">Arca lo frena antes de que el dinero salga.</p>
            </Reveal>
          </div>
        </div>
      </Band>

      {/* ───── Para quién es ───── */}
      <Band id="para-quien" panel>
        <Reveal className="text-center">
          <Pre>Para quién es</Pre>
          <H2>Para quien entrega dinero con un fin</H2>
          <p className="mx-auto mt-5 max-w-xl text-lg text-slate-blue">Si das fondos y necesitás saber que se usaron como se prometió, Arca es para vos.</p>
        </Reveal>
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {AUDIENCE.map((a, i) => (
            <Reveal key={a.who} delay={i} className="c-card-sm group border border-edge bg-white p-7 transition-shadow hover:shadow-[0_30px_60px_-36px_rgba(43,11,23,0.55)]">
              <span className="c-tick grid size-12 place-items-center bg-accent/10 text-accent transition-colors group-hover:bg-accent group-hover:text-white">
                <Icon name={a.icon} />
              </span>
              <p className="mt-6 text-lg font-bold leading-snug">{a.who}</p>
              <p className="mt-2 text-slate-blue">{a.text}</p>
            </Reveal>
          ))}
        </div>
      </Band>

      {/* ───── Cómo funciona ───── */}
      <Band id="como-funciona">
        <Reveal className="text-center">
          <Pre>Cómo funciona</Pre>
          <H2>Tres pasos, sin enredos</H2>
        </Reveal>
        <ol className="mt-14 grid items-center gap-8 md:grid-cols-[1fr_1.25fr_1fr]">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <Reveal delay={i}>
                <div className={`c-card tint relative overflow-hidden ${i === 1 ? "aspect-[4/5]" : "aspect-square"}`}>
                  <Image src={`/fotos/${s.photo}.jpg`} alt={s.alt} fill sizes="(min-width: 768px) 420px, 100vw" className="photo object-cover" />
                  <span className="c-tick absolute left-4 top-4 bg-white px-3 py-1.5 text-sm font-bold text-accent shadow">Paso {i + 1}</span>
                </div>
                <p className={`mt-5 font-bold tracking-tight ${i === 1 ? "text-2xl" : "text-xl"}`}>{s.title}</p>
                <p className="mt-1 text-slate-blue">{s.text}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </Band>

      {/* ───── Las reglas ───── */}
      <Band panel>
        <div className="grid items-center gap-14 lg:grid-cols-2">
          <div className="lg:order-2">
            <Reveal className="relative">
              <div className="c-card tint relative aspect-[4/3] overflow-hidden">
                <Image src="/fotos/obras.jpg" alt="Obra vial con puente" fill sizes="(min-width: 1024px) 540px, 100vw" className="object-cover" />
              </div>
              <div className="c-card-sm absolute -bottom-8 left-4 w-72 border border-edge bg-white p-5 shadow-[0_24px_50px_-24px_rgba(43,11,23,0.6)] sm:left-8">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-bold">Solicitud #14</span>
                  <span className="c-tick bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">Bloqueada</span>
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
              <Pre>Reglas que se cumplen solas</Pre>
              <H2>Ningún pago sale sin cumplir</H2>
              <p className="mt-5 max-w-md text-lg text-slate-blue">Cada solicitud se revisa antes de pagar. Si rompe una regla, no sale.</p>
            </Reveal>
            <ul className="mt-8 space-y-3.5">
              {RULES.map((r, i) => (
                <li key={r}>
                  <Reveal delay={i + 1} className="flex items-start gap-3 text-lg">
                    <Tick />
                    {r}
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Band>

      {/* ───── Alertas con IA ───── */}
      <Band id="alertas">
        <div className="grid items-center gap-14 lg:grid-cols-2">
          <div>
            <Reveal>
              <Pre>Alertas inteligentes</Pre>
              <H2>La IA avisa. Una persona decide</H2>
              <p className="mt-5 max-w-md text-lg text-slate-blue">
                Cada pago recibe un puntaje de riesgo. Si es alto, nadie lo aprueba sin explicar por qué, y esa explicación queda guardada.
              </p>
            </Reveal>
            <ul className="mt-8 space-y-3.5">
              {ALERTS.map((a, i) => (
                <li key={a}>
                  <Reveal delay={i + 1} className="flex items-start gap-3 text-lg">
                    <Tick tone="warn" />
                    {a}
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
          <Reveal delay={1} className="c-card relative overflow-hidden bg-navy p-6 sm:p-10">
            <div aria-hidden className="card-sheen pointer-events-none absolute inset-0" />
            <div className="c-card-sm relative bg-white p-6 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.6)]">
              <div className="flex items-center justify-between gap-3">
                <p className="font-bold">Bacheo calle La Esperanza (ampliación)</p>
                <span className="c-tick shrink-0 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">Riesgo alto</span>
              </div>
              <div className="mt-6 flex items-end justify-between">
                <div>
                  <p className="text-sm text-slate-blue">Monto solicitado</p>
                  <p className="text-3xl font-extrabold tabular-nums">₡15 M</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-slate-blue">Compras parecidas</p>
                  <p className="text-3xl font-extrabold tabular-nums text-slate-blue/80">₡4,5 M</p>
                </div>
              </div>
              <div className="mt-6 h-2.5 overflow-hidden rounded-full bg-edge" role="img" aria-label="Puntaje de riesgo 94 de 100">
                <div className="h-full w-[94%] rounded-full bg-gradient-to-r from-steel to-red-600" />
              </div>
              <div className="mt-2 flex justify-between text-sm">
                <span className="text-slate-blue">Puntaje de riesgo</span>
                <b className="tabular-nums">94 / 100</b>
              </div>
              <p className="mt-5 border-t border-edge pt-4 text-sm font-semibold text-red-700">
                Cuesta 233 % más que lo habitual. Aprobarlo exige una justificación por escrito.
              </p>
            </div>
            <p className="relative mt-5 text-center text-sm text-white/60">Ejemplo con datos ficticios.</p>
          </Reveal>
        </div>
      </Band>

      {/* ───── Demo ───── */}
      <Band id="demo" panel>
        <Reveal className="text-center">
          <Pre>Demo interactiva</Pre>
          <H2>Probalo vos</H2>
          <p className="mx-auto mt-5 max-w-md text-lg text-slate-blue">Simulá pagos y mirá cuáles cumplen la regla y cuáles se frenan.</p>
        </Reveal>
        <Reveal delay={1} className="mx-auto mt-12 max-w-3xl">
          <LiveDemo />
          <p className="mt-4 text-center text-sm text-slate-blue">Simulación con proveedores ficticios.</p>
        </Reveal>
      </Band>

      {/* ───── Por qué Arca ───── */}
      <Band id="diferente">
        <Reveal className="text-center">
          <Pre>Por qué Arca</Pre>
          <H2>No es otra auditoría</H2>
        </Reveal>
        <Reveal delay={1} className="c-card mx-auto mt-12 max-w-4xl overflow-hidden border border-edge">
          <div className="grid grid-cols-2 items-center bg-mist px-5 py-5 text-sm font-semibold text-slate-blue sm:grid-cols-3 sm:px-8">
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
                <Cross className="text-slate-blue/50" />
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

      {/* ───── Vista ciudadana ───── */}
      <Band panel>
        <Reveal className="c-card grid items-stretch overflow-hidden bg-white lg:grid-cols-2">
          <div className="tint relative aspect-[4/3] lg:aspect-auto lg:min-h-[30rem]">
            <Image src="/fotos/ministerio.jpg" alt="Edificio de obras públicas" fill sizes="(min-width: 1024px) 560px, 100vw" className="object-cover" />
          </div>
          <div className="p-8 sm:p-12">
            <Pre>Vista ciudadana</Pre>
            <H2 className="sm:text-4xl">Cualquiera puede seguir el dinero</H2>
            <p className="mt-4 text-slate-blue">Sin registrarse y sin saber de tecnología.</p>
            <ul className="mt-6 divide-y divide-edge">
              {PUBLIC_LIST.map((p) => (
                <li key={p.what} className="flex items-baseline justify-between gap-4 py-3.5">
                  <span>
                    <span className="block font-bold">{p.what}</span>
                    <span className="text-sm text-slate-blue">{p.who}</span>
                  </span>
                  <span className="font-bold tabular-nums">{p.amount}</span>
                </li>
              ))}
            </ul>
            <Link href="/explorar" className="c-btn btn-premium mt-7 inline-flex items-center gap-2.5 px-6 py-3.5 font-semibold text-white">
              Ver un ejemplo real <Arrow />
            </Link>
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
              <details key={f.q} className="group py-6">
                <summary className="flex items-center justify-between gap-6 text-lg font-semibold">
                  {f.q}
                  <span aria-hidden className="plus text-2xl font-light leading-none text-steel">+</span>
                </summary>
                <p className="mt-3 max-w-xl text-slate-blue">{f.a}</p>
              </details>
            ))}
          </Reveal>
        </div>
      </Band>

      {/* ───── Cierre y contacto ───── */}
      <Band id="contacto">
        <Reveal className="c-section hero-dark relative overflow-hidden px-6 py-20 text-center text-white sm:py-28">
          <Arch className="absolute -bottom-16 -left-16 size-64 text-white/[0.06]" />
          <Arch className="absolute -right-10 -top-10 size-40 rotate-180 text-white/[0.05]" />
          <Pre light>Empecemos</Pre>
          <h2 className="relative mx-auto mt-4 max-w-2xl text-4xl font-extrabold leading-[1.04] tracking-[-0.035em] sm:text-6xl">
            Cada colón, con su destino escrito<span className="text-rose">.</span>
          </h2>
          <p className="relative mx-auto mt-6 max-w-lg text-lg text-white/70">
            Un piloto con un fondo, sus proveedores y una persona que revise. Hecho en Costa Rica.
          </p>
          <div className="relative mt-10 flex flex-wrap items-center justify-center gap-4">
            <HaloButton href="#contacto" pilot light>Quiero un piloto</HaloButton>
            <Link href="/demo" className="c-btn inline-flex items-center gap-2 border border-white/25 px-6 py-3.5 font-semibold transition hover:bg-white/10">
              Entrar a la demo <Arrow />
            </Link>
          </div>
          <p className="relative mt-7 text-sm text-white/50">{CONTACT_EMAIL}</p>
        </Reveal>
        <div aria-hidden className="mt-20 select-none opacity-[0.06]">
          <Image src="/img/logo-negro.png" alt="" width={791} height={215} className="h-auto w-full" />
        </div>
      </Band>
    </div>
  );
}
