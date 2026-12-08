import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import { LiveDemo } from "@/components/landing/live-demo";
import { PilotModal } from "@/components/landing/pilot-modal";
import { Reveal } from "@/components/landing/reveal";
import { RotatingText } from "@/components/landing/rotating-text";
import { Arch } from "@/components/landing/shapes";
import CountUp from "@/components/reactbits/CountUp";
import { T } from "@/components/t";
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

const HEADLINE_ES = "Solo se paga lo aprobado. Si algo se desvía, lo frenamos";
const HEADLINE_EN = "Only approved spending gets paid. If anything deviates, we stop it";
const PHRASES_ES = ["antes de pagar.", "en el momento.", "sin excepciones."];
const PHRASES_EN = ["before payment.", "in real time.", "no exceptions."];

const PAINS = [
  {
    titleEs: "La auditoría llega tarde",
    titleEn: "Audits arrive too late",
    textEs: "Revisa meses después, cuando el dinero ya salió.",
    textEn: "They review spending months later, after the money is already gone.",
  },
  {
    titleEs: "El gasto cambia de fin",
    titleEn: "Spending shifts purpose",
    textEs: "Un presupuesto para calles termina pagando otra cosa.",
    textEn: "A budget earmarked for roads ends up paying for something else.",
  },
  {
    titleEs: "Nadie lo puede ver",
    titleEn: "Nobody can see it",
    textEs: "Quien entrega el dinero se entera por un informe, y la ciudadanía ni eso.",
    textEn: "Funders find out from a final report—and citizens not even that.",
  },
];

const AUDIENCE: { whoEs: string; whoEn: string; textEs: string; textEn: string; icon: keyof typeof ICONS }[] = [
  {
    whoEs: "Cooperación internacional",
    whoEn: "International cooperation",
    textEs: "Mirá en tiempo real cómo se usa cada donación, sin esperar el informe final.",
    textEn: "Track how every grant is used in real time, without waiting for the final report.",
    icon: "globe",
  },
  {
    whoEs: "ONG y fundaciones",
    whoEn: "NGOs & foundations",
    textEs: "Demostrales a tus donantes que el dinero se usó como se prometió.",
    textEn: "Show donors verifiable proof that funds were spent exactly as pledged.",
    icon: "heart",
  },
  {
    whoEs: "Gobiernos locales",
    whoEn: "Local governments",
    textEs: "Ejecutá transferencias con fines específicos con menos trabajo de liquidación.",
    textEn: "Execute earmarked transfers with far less reconciliation overhead.",
    icon: "building",
  },
  {
    whoEs: "Entes que transfieren fondos",
    whoEn: "Grant-making agencies",
    textEs: "Supervisá en un solo lugar lo que giraste a cientos de entidades.",
    textEn: "Oversee disbursements across hundreds of executing entities in one place.",
    icon: "flow",
  },
];

const STEPS = [
  {
    photo: "planos",
    alt: "Plano de un puente",
    titleEs: "Se aprueba el presupuesto",
    titleEn: "Approve the budget",
    textEs: "Para un fin específico, con un plazo y proveedores autorizados.",
    textEn: "Locked to a specific purpose, a deadline, and authorized suppliers.",
  },
  {
    photo: "alcaldia",
    alt: "Fachada de una alcaldía",
    titleEs: "Se pide un pago",
    titleEn: "Request a payment",
    textEs: "La institución elige proveedor y partida, y adjunta la factura.",
    textEn: "The executing entity selects the supplier and line item, and attaches the invoice.",
  },
  {
    photo: "pavimentando",
    alt: "Obreros pavimentando una calle",
    titleEs: "La regla decide si sale",
    titleEn: "Rules decide execution",
    textEs: "Si cumple, se paga. Si no, se bloquea y queda el registro.",
    textEn: "If it complies, it pays out. If not, it is blocked and logged permanently.",
  },
];

const RULES = [
  { es: "Hay saldo en la partida", en: "Sufficient balance in the budget line" },
  { es: "El proveedor está autorizado", en: "The supplier is pre-authorized" },
  { es: "El presupuesto está vigente", en: "The budget is still within its validity window" },
  { es: "La factura no se usó antes", en: "The invoice has not been used before" },
  { es: "Si el riesgo es alto, una persona lo justifica por escrito", en: "If risk is high, a reviewer must justify approval in writing" },
];

const ALERTS = [
  { es: "Precios muy por encima de lo normal", en: "Prices far above historical norms" },
  { es: "Compras partidas en pedazos para esquivar controles", en: "Split purchases designed to bypass thresholds" },
  { es: "Un solo proveedor que se lleva casi todo", en: "A single supplier capturing nearly all funds" },
  { es: "Facturas casi idénticas", en: "Near-duplicate invoices" },
];

const COMPARE = [
  {
    topicEs: "Cuándo se revisa",
    topicEn: "When it's reviewed",
    oldEs: "Meses después",
    oldEn: "Months later",
    arcaEs: "Antes de pagar",
    arcaEn: "Before payment",
  },
  {
    topicEs: "Si el pago no cumple",
    topicEn: "If a payment breaks a rule",
    oldEs: "Se paga igual",
    oldEn: "Paid anyway",
    arcaEs: "Se bloquea",
    arcaEn: "Blocked automatically",
  },
  {
    topicEs: "Quién lo puede ver",
    topicEn: "Who can inspect it",
    oldEs: "Solo auditores",
    oldEn: "Auditors only",
    arcaEs: "Cualquier persona",
    arcaEn: "Anyone",
  },
  {
    topicEs: "Dónde queda el registro",
    topicEn: "Where the record lives",
    oldEs: "Papeles y Excel",
    oldEn: "Paper & spreadsheets",
    arcaEs: "Público y sin poder borrarse",
    arcaEn: "Public and tamper-proof",
  },
];

const PUBLIC_LIST = [
  {
    whatEs: "Asfaltado de la calle principal",
    whatEn: "Main street paving",
    who: "Constructora Río Claro",
    amount: "₡18 000 000",
  },
  {
    whatEs: "Bacheo del barrio norte",
    whatEn: "North neighborhood pothole repair",
    who: "Asfaltos del Valle",
    amount: "₡12 000 000",
  },
  {
    whatEs: "Cunetas y alcantarillado",
    whatEn: "Gutters and storm drains",
    who: "Constructora Río Claro",
    amount: "₡9 000 000",
  },
];

const FAQ = [
  {
    qEs: "¿Hay que saber de tecnología para usarlo?",
    qEn: "Do users need technical expertise?",
    aEs: "No. Quien pide, aprueba o revisa un pago usa pantallas normales, como cualquier sistema de gestión.",
    aEn: "No. Anyone requesting, approving, or reviewing a payment uses familiar screens—just like any standard management tool.",
  },
  {
    qEs: "¿La IA aprueba o rechaza pagos?",
    qEn: "Does AI approve or reject payments?",
    aEs: "No. La IA solo avisa qué conviene revisar. Las reglas obligatorias se cumplen solas y lo dudoso lo decide una persona, que deja su justificación por escrito.",
    aEn: "No. AI only flags what deserves a closer look. Mandatory rules execute automatically, and edge cases are decided by a human who records a written justification.",
  },
  {
    qEs: "¿Para quién es Arca?",
    qEn: "Who is Arca built for?",
    aEs: "Para quien entrega dinero con un fin: fondos de cooperación, ONG y fundaciones, gobiernos locales y entes que transfieren fondos.",
    aEn: "For anyone disbursing earmarked funds: international cooperation agencies, NGOs and foundations, local governments, and grant-making institutions.",
  },
  {
    qEs: "¿Ya funciona?",
    qEn: "Is it working today?",
    aEs: "Sí. Hay una versión de prueba, con datos ficticios, que recorre todo el ciclo: presupuesto, solicitud, revisión y pago.",
    aEn: "Yes. A live interactive demo with sample data walks through the full cycle: budget setup, payment request, review, and settlement.",
  },
  {
    qEs: "¿Cómo empezamos?",
    qEn: "How do we get started?",
    aEs: "Con un piloto: un fondo o programa, sus proveedores y una persona que revise. Escribinos y lo armamos juntos.",
    aEn: "With a focused pilot: one fund or program, its authorized suppliers, and a designated reviewer. Reach out and we'll set it up together.",
  },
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
            <Pre light>
              <T
                es="Para fondos públicos, de cooperación y de fundaciones"
                en="For public funds, international cooperation, and foundations"
              />
            </Pre>
          </div>
          <h1 className="mt-6 text-[2.6rem] font-extrabold leading-[1.02] tracking-[-0.045em] sm:text-7xl">
            <T
              es={HEADLINE_ES.split(" ").map((w, n) => (
                <span key={n}>
                  <span className="word" style={{ "--i": n + 1 } as CSSProperties}>{w}</span>{" "}
                </span>
              ))}
              en={HEADLINE_EN.split(" ").map((w, n) => (
                <span key={n}>
                  <span className="word" style={{ "--i": n + 1 } as CSSProperties}>{w}</span>{" "}
                </span>
              ))}
            />
            <span className="block text-rose">
              <T
                es={<RotatingText key="es" phrases={PHRASES_ES} />}
                en={<RotatingText key="en" phrases={PHRASES_EN} />}
              />
            </span>
          </h1>
          <p className="rise mx-auto mt-7 max-w-xl text-lg leading-relaxed text-white/70 sm:text-xl" style={{ "--i": 16 } as CSSProperties}>
            <T
              es="Arca ata cada colón a un fin, un plazo y proveedores autorizados. Quien entrega los fondos ve en tiempo real cómo se usan."
              en="Arca ties every colón to a purpose, a deadline, and authorized suppliers. Funders see how every cent is used in real time."
            />
          </p>
          <div className="rise mt-10 flex flex-wrap items-center justify-center gap-4" style={{ "--i": 18 } as CSSProperties}>
            <HaloButton href="#contacto" pilot>
              <T es="Quiero un piloto" en="Request a pilot" />
            </HaloButton>
            <Link href="/demo" className="c-btn inline-flex items-center gap-2 border border-white/20 px-6 py-3.5 font-semibold text-white/90 transition hover:border-white/50 hover:text-white">
              <T es="Entrar a la demo" en="Try the demo" /> <Arrow />
            </Link>
          </div>
        </div>
        <div className="relative mx-auto max-w-6xl px-5 pb-20 sm:pb-28">
          {/* Captura real de la demo, como una ventana del navegador */}
          <Link href="/panel" className="rise group block">
            <div className="c-card overflow-hidden border border-white/15 bg-white/10 p-2 shadow-[0_50px_100px_-40px_rgba(0,0,0,0.85)] backdrop-blur sm:p-3">
              <div className="flex items-center gap-2 px-2 pb-2 sm:pb-3">
                <i className="size-2.5 rounded-full bg-white/25" />
                <i className="size-2.5 rounded-full bg-white/25" />
                <i className="size-2.5 rounded-full bg-white/25" />
                <span className="mx-auto hidden rounded-full bg-white/10 px-4 py-1 text-xs text-white/60 sm:block">
                  <T es="arca · panel" en="arca · dashboard" />
                </span>
              </div>
              <div className="relative overflow-hidden rounded-[14px] sm:rounded-[20px]">
                <Image src="/img/demo-panel.webp" alt="Arca dashboard preview" width={2880} height={1400} sizes="(min-width: 1152px) 1100px, 100vw" priority className="block h-auto w-full transition duration-500 group-hover:scale-[1.01]" />
                <span className="c-btn absolute bottom-4 right-4 inline-flex items-center gap-2 bg-accent px-4 py-2.5 text-sm font-semibold text-white opacity-0 shadow-lg transition group-hover:opacity-100 sm:bottom-6 sm:right-6">
                  <T es="Entrar a la demo" en="Try the demo" /> <Arrow />
                </span>
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* ───── Video de 30 segundos ───── */}
      <Band id="video">
        <Reveal className="text-center">
          <Pre><T es="En 30 segundos" en="In 30 seconds" /></Pre>
          <H2><T es="Mirá cómo Arca frena un pago indebido" en="Watch Arca stop an invalid payment" /></H2>
          <p className="mx-auto mt-5 max-w-md text-lg text-slate-blue">
            <T es="Capturas reales de la demo en Stellar Testnet." en="Real screen recordings from the demo on Stellar Testnet." />
          </p>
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
              <Image src="/fotos/bacheo.jpg" alt="Road repair crew" fill sizes="(min-width: 1024px) 540px, 100vw" className="object-cover" />
            </div>
            <div className="c-card-sm absolute -bottom-6 right-4 bg-navy px-6 py-5 text-white shadow-[0_24px_50px_-20px_rgba(43,11,23,0.8)] sm:right-8">
              <p className="text-4xl font-extrabold tracking-tight">
                <CountUp from={0} to={30} duration={2.2} prefix="≈ " suffix="%" />
              </p>
              <p className="mt-1 max-w-[13rem] text-sm text-white/70">
                <T
                  es="de la inversión pública se pierde por ineficiencias, según el FMI."
                  en="of public investment is lost to inefficiencies, according to the IMF."
                />
              </p>
            </div>
          </Reveal>
          <div>
            <Reveal>
              <Pre><T es="¿Te suena?" en="Sound familiar?" /></Pre>
              <H2><T es="El dinero se desvía en el camino" en="Funds drift off course along the way" /></H2>
            </Reveal>
            <div className="mt-8 space-y-3">
              {PAINS.map((p, i) => (
                <Reveal key={p.titleEs} delay={i + 1} className="c-card-sm border border-edge bg-mist px-6 py-5">
                  <p className="text-lg font-bold"><T es={p.titleEs} en={p.titleEn} /></p>
                  <p className="mt-0.5 text-slate-blue"><T es={p.textEs} en={p.textEn} /></p>
                </Reveal>
              ))}
            </div>
            <Reveal delay={4} className="mt-6 border-l-[3px] border-steel pl-4">
              <p className="text-lg font-semibold">
                <T es="Arca lo frena antes de que el dinero salga." en="Arca stops it before the money ever leaves." />
              </p>
            </Reveal>
          </div>
        </div>
      </Band>

      {/* ───── Para quién es ───── */}
      <Band id="para-quien" panel>
        <Reveal className="text-center">
          <Pre><T es="Para quién es" en="Who it's for" /></Pre>
          <H2><T es="Para quien entrega dinero con un fin" en="Built for anyone funding a specific purpose" /></H2>
          <p className="mx-auto mt-5 max-w-xl text-lg text-slate-blue">
            <T
              es="Si das fondos y necesitás saber que se usaron como se prometió, Arca es para vos."
              en="If you disburse funds and need proof they were used as promised, Arca is built for you."
            />
          </p>
        </Reveal>
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {AUDIENCE.map((a, i) => (
            <Reveal key={a.whoEs} delay={i} className="c-card-sm group border border-edge bg-white p-7 transition-shadow hover:shadow-[0_30px_60px_-36px_rgba(43,11,23,0.55)]">
              <span className="c-tick grid size-12 place-items-center bg-accent/10 text-accent transition-colors group-hover:bg-accent group-hover:text-white">
                <Icon name={a.icon} />
              </span>
              <p className="mt-6 text-lg font-bold leading-snug"><T es={a.whoEs} en={a.whoEn} /></p>
              <p className="mt-2 text-slate-blue"><T es={a.textEs} en={a.textEn} /></p>
            </Reveal>
          ))}
        </div>
      </Band>

      {/* ───── Cómo funciona ───── */}
      <Band id="como-funciona">
        <Reveal className="text-center">
          <Pre><T es="Cómo funciona" en="How it works" /></Pre>
          <H2><T es="Tres pasos, sin enredos" en="Three steps, zero friction" /></H2>
        </Reveal>
        <ol className="mt-14 grid items-center gap-8 md:grid-cols-[1fr_1.25fr_1fr]">
          {STEPS.map((s, i) => (
            <li key={s.titleEs}>
              <Reveal delay={i}>
                <div className={`c-card tint relative overflow-hidden ${i === 1 ? "aspect-[4/5]" : "aspect-square"}`}>
                  <Image src={`/fotos/${s.photo}.jpg`} alt={s.alt} fill sizes="(min-width: 768px) 420px, 100vw" className="photo object-cover" />
                  <span className="c-tick absolute left-4 top-4 bg-white px-3 py-1.5 text-sm font-bold text-accent shadow">
                    <T es={`Paso ${i + 1}`} en={`Step ${i + 1}`} />
                  </span>
                </div>
                <p className={`mt-5 font-bold tracking-tight ${i === 1 ? "text-2xl" : "text-xl"}`}>
                  <T es={s.titleEs} en={s.titleEn} />
                </p>
                <p className="mt-1 text-slate-blue">
                  <T es={s.textEs} en={s.textEn} />
                </p>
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
                <Image src="/fotos/obras.jpg" alt="Road infrastructure bridge project" fill sizes="(min-width: 1024px) 540px, 100vw" className="object-cover" />
              </div>
              <div className="c-card-sm absolute -bottom-8 left-4 w-72 border border-edge bg-white p-5 shadow-[0_24px_50px_-24px_rgba(43,11,23,0.6)] sm:left-8">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-bold"><T es="Solicitud #14" en="Request #14" /></span>
                  <span className="c-tick bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">
                    <T es="Bloqueada" en="Blocked" />
                  </span>
                </div>
                <div className="mt-3 flex justify-between text-sm">
                  <span className="text-slate-blue">Eventos y Banquetes Aurora</span>
                  <b className="tabular-nums"><T es="₡6,5 M" en="₡6.5M" /></b>
                </div>
                <p className="mt-3 flex items-center gap-2 border-t border-edge pt-3 text-sm font-semibold text-red-700">
                  <Cross /> <T es="Proveedor no autorizado" en="Unauthorized supplier" />
                </p>
              </div>
            </Reveal>
          </div>
          <div className="lg:order-1">
            <Reveal>
              <Pre><T es="Reglas que se cumplen solas" en="Self-enforcing rules" /></Pre>
              <H2><T es="Ningún pago sale sin cumplir" en="No payment leaves without compliance" /></H2>
              <p className="mt-5 max-w-md text-lg text-slate-blue">
                <T
                  es="Cada solicitud se revisa antes de pagar. Si rompe una regla, no sale."
                  en="Every request is checked before disbursement. If it breaks a rule, it doesn't go through."
                />
              </p>
            </Reveal>
            <ul className="mt-8 space-y-3.5">
              {RULES.map((r, i) => (
                <li key={r.es}>
                  <Reveal delay={i + 1} className="flex items-start gap-3 text-lg">
                    <Tick />
                    <T es={r.es} en={r.en} />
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
              <Pre><T es="Alertas inteligentes" en="Smart alerts" /></Pre>
              <H2><T es="La IA avisa. Una persona decide" en="AI flags risk. Humans decide" /></H2>
              <p className="mt-5 max-w-md text-lg text-slate-blue">
                <T
                  es="Cada pago recibe un puntaje de riesgo. Si es alto, nadie lo aprueba sin explicar por qué, y esa explicación queda guardada."
                  en="Every payment receives a risk score. When risk is high, no one can approve it without writing a justification—stored permanently on record."
                />
              </p>
            </Reveal>
            <ul className="mt-8 space-y-3.5">
              {ALERTS.map((a, i) => (
                <li key={a.es}>
                  <Reveal delay={i + 1} className="flex items-start gap-3 text-lg">
                    <Tick tone="warn" />
                    <T es={a.es} en={a.en} />
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
          <Reveal delay={1} className="c-card relative overflow-hidden bg-navy p-6 sm:p-10">
            <div aria-hidden className="card-sheen pointer-events-none absolute inset-0" />
            <div className="c-card-sm relative bg-white p-6 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.6)]">
              <div className="flex items-center justify-between gap-3">
                <p className="font-bold">
                  <T es="Bacheo calle La Esperanza (ampliación)" en="La Esperanza St. patching (expansion)" />
                </p>
                <span className="c-tick shrink-0 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">
                  <T es="Riesgo alto" en="High risk" />
                </span>
              </div>
              <div className="mt-6 flex items-end justify-between">
                <div>
                  <p className="text-sm text-slate-blue"><T es="Monto solicitado" en="Requested amount" /></p>
                  <p className="text-3xl font-extrabold tabular-nums"><T es="₡15 M" en="₡15M" /></p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-slate-blue"><T es="Compras parecidas" en="Similar purchases" /></p>
                  <p className="text-3xl font-extrabold tabular-nums text-slate-blue/80"><T es="₡4,5 M" en="₡4.5M" /></p>
                </div>
              </div>
              <div className="mt-6 h-2.5 overflow-hidden rounded-full bg-edge" role="img" aria-label="Risk score 94 out of 100">
                <div className="h-full w-[94%] rounded-full bg-gradient-to-r from-steel to-red-600" />
              </div>
              <div className="mt-2 flex justify-between text-sm">
                <span className="text-slate-blue"><T es="Puntaje de riesgo" en="Risk score" /></span>
                <b className="tabular-nums">94 / 100</b>
              </div>
              <p className="mt-5 border-t border-edge pt-4 text-sm font-semibold text-red-700">
                <T
                  es="Cuesta 233 % más que lo habitual. Aprobarlo exige una justificación por escrito."
                  en="233% higher than usual. Approving this payment requires a written justification."
                />
              </p>
            </div>
            <p className="relative mt-5 text-center text-sm text-white/60">
              <T es="Ejemplo con datos ficticios." en="Illustrative example with fictional data." />
            </p>
          </Reveal>
        </div>
      </Band>

      {/* ───── Demo ───── */}
      <Band id="demo" panel>
        <Reveal className="text-center">
          <Pre><T es="Demo interactiva" en="Interactive demo" /></Pre>
          <H2><T es="Probalo vos" en="Try it yourself" /></H2>
          <p className="mx-auto mt-5 max-w-md text-lg text-slate-blue">
            <T
              es="Simulá pagos y mirá cuáles cumplen la regla y cuáles se frenan."
              en="Simulate payments and see which ones pass the rules and which get blocked."
            />
          </p>
        </Reveal>
        <Reveal delay={1} className="mx-auto mt-12 max-w-3xl">
          <LiveDemo />
          <p className="mt-4 text-center text-sm text-slate-blue">
            <T es="Simulación con proveedores ficticios." en="Simulation using fictional suppliers." />
          </p>
        </Reveal>
      </Band>

      {/* ───── Por qué Arca ───── */}
      <Band id="diferente">
        <Reveal className="text-center">
          <Pre><T es="Por qué Arca" en="Why Arca" /></Pre>
          <H2><T es="No es otra auditoría" en="Not just another audit" /></H2>
        </Reveal>
        <Reveal delay={1} className="c-card mx-auto mt-12 max-w-4xl overflow-hidden border border-edge">
          <div className="grid grid-cols-2 items-center bg-mist px-5 py-5 text-sm font-semibold text-slate-blue sm:grid-cols-3 sm:px-8">
            <span className="hidden sm:block" />
            <span><T es="Lo de siempre" en="Status quo" /></span>
            <span>
              <Image src="/img/logo-negro.png" alt="Arca" width={791} height={215} className="h-6 w-auto" />
            </span>
          </div>
          {COMPARE.map((c) => (
            <div key={c.topicEs} className="grid grid-cols-2 items-center gap-x-3 gap-y-2 border-t border-edge px-5 py-5 sm:grid-cols-3 sm:px-8">
              <span className="col-span-2 font-bold sm:col-span-1"><T es={c.topicEs} en={c.topicEn} /></span>
              <span className="flex items-center gap-2 text-slate-blue">
                <Cross className="text-slate-blue/50" />
                <T es={c.oldEs} en={c.oldEn} />
              </span>
              <span className="flex items-center gap-2 font-semibold text-accent">
                <Check className="text-steel" />
                <T es={c.arcaEs} en={c.arcaEn} />
              </span>
            </div>
          ))}
        </Reveal>
      </Band>

      {/* ───── Vista ciudadana ───── */}
      <Band panel>
        <Reveal className="c-card grid items-stretch overflow-hidden bg-white lg:grid-cols-2">
          <div className="tint relative aspect-[4/3] lg:aspect-auto lg:min-h-[30rem]">
            <Image src="/fotos/ministerio.jpg" alt="Public works building" fill sizes="(min-width: 1024px) 560px, 100vw" className="object-cover" />
          </div>
          <div className="p-8 sm:p-12">
            <Pre><T es="Vista ciudadana" en="Citizen view" /></Pre>
            <H2 className="sm:text-4xl"><T es="Cualquiera puede seguir el dinero" en="Anyone can follow the money" /></H2>
            <p className="mt-4 text-slate-blue">
              <T es="Sin registrarse y sin saber de tecnología." en="No sign-up required, no technical background needed." />
            </p>
            <ul className="mt-6 divide-y divide-edge">
              {PUBLIC_LIST.map((p) => (
                <li key={p.whatEs} className="flex items-baseline justify-between gap-4 py-3.5">
                  <span>
                    <span className="block font-bold"><T es={p.whatEs} en={p.whatEn} /></span>
                    <span className="text-sm text-slate-blue">{p.who}</span>
                  </span>
                  <span className="font-bold tabular-nums">{p.amount}</span>
                </li>
              ))}
            </ul>
            <Link href="/explorar" className="c-btn btn-premium mt-7 inline-flex items-center gap-2.5 px-6 py-3.5 font-semibold text-white">
              <T es="Ver un ejemplo real" en="Explore a live example" /> <Arrow />
            </Link>
          </div>
        </Reveal>
      </Band>

      {/* ───── Preguntas ───── */}
      <Band id="preguntas">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <Reveal>
            <Pre><T es="Preguntas" en="FAQ" /></Pre>
            <H2><T es="Lo que nos preguntan" en="Frequently asked questions" /></H2>
          </Reveal>
          <Reveal delay={1} className="faq divide-y divide-edge border-y border-edge">
            {FAQ.map((f) => (
              <details key={f.qEs} className="group py-6">
                <summary className="flex items-center justify-between gap-6 text-lg font-semibold">
                  <T es={f.qEs} en={f.qEn} />
                  <span aria-hidden className="plus text-2xl font-light leading-none text-steel">+</span>
                </summary>
                <p className="mt-3 max-w-xl text-slate-blue"><T es={f.aEs} en={f.aEn} /></p>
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
          <Pre light><T es="Empecemos" en="Get started" /></Pre>
          <h2 className="relative mx-auto mt-4 max-w-2xl text-4xl font-extrabold leading-[1.04] tracking-[-0.035em] sm:text-6xl">
            <T es="Cada colón, con su destino escrito" en="Every colón, bound to its purpose" />
            <span className="text-rose">.</span>
          </h2>
          <p className="relative mx-auto mt-6 max-w-lg text-lg text-white/70">
            <T
              es="Un piloto con un fondo, sus proveedores y una persona que revise. Hecho en Costa Rica."
              en="Start with one fund, its suppliers, and a reviewer. Built in Costa Rica."
            />
          </p>
          <div className="relative mt-10 flex flex-wrap items-center justify-center gap-4">
            <HaloButton href="#contacto" pilot light>
              <T es="Quiero un piloto" en="Request a pilot" />
            </HaloButton>
            <Link href="/demo" className="c-btn inline-flex items-center gap-2 border border-white/25 px-6 py-3.5 font-semibold transition hover:bg-white/10">
              <T es="Entrar a la demo" en="Try the demo" /> <Arrow />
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
