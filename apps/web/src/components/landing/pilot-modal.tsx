"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { useLocale } from "@/components/i18n-provider";
import { CONTACT_EMAIL } from "@/lib/contact";
import { pick } from "@/lib/i18n";

import { Letters } from "../letters";
import { Arch } from "./shapes";

const TYPES = [
  { id: "coop", es: "Cooperación internacional", en: "International cooperation" },
  { id: "ngo", es: "ONG o fundación", en: "NGO or foundation" },
  { id: "gov", es: "Gobierno local", en: "Local government" },
  { id: "funder", es: "Ente que transfiere fondos", en: "Grant-making agency" },
  { id: "other", es: "Otro", en: "Other" },
] as const;

const STEPS = 3;

/**
 * Formulario por pasos para pedir un piloto. Se abre desde cualquier elemento
 * con el atributo data-pilot. No hay servidor: al final arma un correo.
 */
export function PilotModal() {
  const { locale } = useLocale();
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [step, setStep] = useState(0);
  const [f, setF] = useState({ name: "", role: "", org: "", type: "", contact: "", note: "" });
  const first = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement).closest("[data-pilot]");
      if (!el) return;
      e.preventDefault();
      setOpen(true);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    const t = window.setTimeout(() => first.current?.focus(), 50);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      window.clearTimeout(t);
    };
  }, [open, step]);

  function close() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setOpen(false);
    setClosing(true);
    window.setTimeout(() => { setOpen(false); setClosing(false); }, 160);
  }

  if (!open) return null;

  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));
  const valid = [f.name.trim().length > 1, f.org.trim().length > 1 && f.type !== "", f.contact.trim().length > 4][step];

  function send() {
    const selectedType = TYPES.find((t) => t.id === f.type);
    const typeLabel = selectedType ? pick(locale, selectedType.es, selectedType.en) : f.type;
    const body = [
      `${pick(locale, "Nombre", "Name")}: ${f.name}`,
      f.role && `${pick(locale, "Puesto", "Role")}: ${f.role}`,
      `${pick(locale, "Organización", "Organization")}: ${f.org}`,
      `${pick(locale, "Tipo", "Type")}: ${typeLabel}`,
      `${pick(locale, "Contacto", "Contact")}: ${f.contact}`,
      f.note && `\n${f.note}`,
    ]
      .filter(Boolean)
      .join("\n");
    const subject = pick(locale, "Quiero un piloto de Arca", "Arca pilot request");
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setStep(STEPS);
  }

  const input = "campo mt-2";
  const step0Title = pick(locale, "¿Con quién hablamos?", "Who are we speaking with?");
  const step1Title = pick(locale, "¿Qué fondo querés cuidar?", "Which fund do you want to safeguard?");
  const step2Title = pick(locale, "¿Cómo te contactamos?", "How can we reach you?");
  const doneTitle = pick(locale, "Casi listo", "Almost done");

  return (
    <div className={`modal-fondo ${closing ? "sale" : ""}`} onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div role="dialog" aria-modal="true" aria-labelledby="pilot-title" className="modal overflow-hidden sm:p-9">
        <Arch className="absolute -bottom-12 -right-12 size-44 rotate-[270deg] text-accent/[0.06]" />
        <button
          type="button"
          aria-label={pick(locale, "Cerrar", "Close")}
          onClick={close}
          className="absolute right-5 top-5 grid size-10 place-items-center rounded-[13px] bg-mist text-lg text-slate-blue transition hover:text-accent"
        >
          ✕
        </button>

        <div className="relative">
          <Image src="/img/logo-negro.png" alt="Arca" width={791} height={215} className="h-7 w-auto" />
          {step < STEPS ? (
            <>
              <div className="mt-6 flex gap-1.5" aria-label={pick(locale, `Paso ${step + 1} de ${STEPS}`, `Step ${step + 1} of ${STEPS}`)}>
                {Array.from({ length: STEPS }).map((_, n) => (
                  <span key={n} className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${n <= step ? "bg-accent" : "bg-edge"}`} />
                ))}
              </div>
            </>
          ) : null}

          {step === 0 && (
            <div className="paso">
              <Letters key={step0Title} id="pilot-title" className="mt-5 text-2xl font-extrabold tracking-tight sm:text-3xl" text={step0Title} />
              <label className="lab mt-6">
                {pick(locale, "Tu nombre", "Your name")}
                <input ref={first} className={input} value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="María Rodríguez" />
              </label>
              <label className="lab mt-4">
                {pick(locale, "Tu puesto", "Your role")}{" "}
                <span className="font-normal text-slate-blue">{pick(locale, "(opcional)", "(optional)")}</span>
                <input
                  className={input}
                  value={f.role}
                  onChange={(e) => set("role", e.target.value)}
                  placeholder={pick(locale, "Directora de programas", "Program Director")}
                />
              </label>
            </div>
          )}

          {step === 1 && (
            <div className="paso">
              <Letters key={step1Title} id="pilot-title" className="mt-5 text-2xl font-extrabold tracking-tight sm:text-3xl" text={step1Title} />
              <label className="lab mt-6">
                {pick(locale, "Organización", "Organization")}
                <input
                  ref={first}
                  className={input}
                  value={f.org}
                  onChange={(e) => set("org", e.target.value)}
                  placeholder={pick(locale, "Fundación Raíces", "Raíces Foundation")}
                />
              </label>
              <p className="lab mt-5">{pick(locale, "Tipo", "Organization type")}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {TYPES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => set("type", t.id)}
                    aria-pressed={f.type === t.id}
                    className={`rounded-xl border-[1.5px] px-3.5 py-2.5 text-sm font-semibold transition ${f.type === t.id ? "border-accent bg-accent text-white" : "border-edge bg-white hover:border-accent"}`}
                  >
                    {pick(locale, t.es, t.en)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="paso">
              <Letters key={step2Title} id="pilot-title" className="mt-5 text-2xl font-extrabold tracking-tight sm:text-3xl" text={step2Title} />
              <label className="lab mt-6">
                {pick(locale, "Correo o WhatsApp", "Email or WhatsApp")}
                <input
                  ref={first}
                  className={input}
                  value={f.contact}
                  onChange={(e) => set("contact", e.target.value)}
                  placeholder={pick(locale, "correo@organizacion.org", "email@organization.org")}
                />
              </label>
              <label className="lab mt-4">
                {pick(locale, "Nota", "Note")} <span className="font-normal">{pick(locale, "(opcional)", "(optional)")}</span>
                <textarea
                  className={`${input} min-h-24 resize-none`}
                  value={f.note}
                  onChange={(e) => set("note", e.target.value)}
                  placeholder={pick(locale, "Monto o programa", "Budget size or program")}
                />
              </label>
            </div>
          )}

          {step === STEPS && (
            <div className="paso pb-4 text-center">
              <span className="c-tick mx-auto mt-6 grid size-14 place-items-center bg-accent text-2xl text-white">✓</span>
              <Letters key={doneTitle} id="pilot-title" className="mt-5 text-2xl font-extrabold tracking-tight sm:text-3xl" text={doneTitle} />
              <p className="mx-auto mt-3 max-w-sm text-slate-blue">
                {pick(
                  locale,
                  "Solo falta enviar el correo. Si no se abrió: ",
                  "Just hit send on the email draft. If it didn't open: ",
                )}
                <b className="text-ink">{CONTACT_EMAIL}</b>.
              </p>
              <button type="button" onClick={() => { close(); setStep(0); }} className="btn mt-7">
                {pick(locale, "Cerrar", "Close")}
              </button>
            </div>
          )}

          {step < STEPS && (
            <div className="mt-8 flex items-center justify-between gap-3">
              {step > 0 ? (
                <button type="button" onClick={() => setStep(step - 1)} className="btn btn-sec">
                  {pick(locale, "Atrás", "Back")}
                </button>
              ) : <span />}
              <button
                type="button"
                disabled={!valid}
                onClick={() => (step === STEPS - 1 ? send() : setStep(step + 1))}
                className="btn px-6"
              >
                {step === STEPS - 1 ? pick(locale, "Enviar", "Send") : pick(locale, "Siguiente →", "Next →")}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
