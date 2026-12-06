"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { CONTACT_EMAIL } from "@/lib/contact";

import { Arch } from "./shapes";

const TYPES = ["Cooperación internacional", "ONG o fundación", "Gobierno local", "Ente que transfiere fondos", "Otro"];
const STEPS = 3;

/**
 * Formulario por pasos para pedir un piloto. Se abre desde cualquier elemento
 * con el atributo data-pilot. No hay servidor: al final arma un correo.
 */
export function PilotModal() {
  const [open, setOpen] = useState(false);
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
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    const t = window.setTimeout(() => first.current?.focus(), 50);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      window.clearTimeout(t);
    };
  }, [open, step]);

  if (!open) return null;

  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));
  const valid = [f.name.trim().length > 1, f.org.trim().length > 1 && f.type !== "", f.contact.trim().length > 4][step];

  function send() {
    const body = [
      `Nombre: ${f.name}`,
      f.role && `Puesto: ${f.role}`,
      `Organización: ${f.org}`,
      `Tipo: ${f.type}`,
      `Contacto: ${f.contact}`,
      f.note && `\n${f.note}`,
    ]
      .filter(Boolean)
      .join("\n");
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Quiero un piloto de Arca")}&body=${encodeURIComponent(body)}`;
    setStep(STEPS);
  }

  const input = "mt-2 w-full c-card-sm border border-edge bg-mist px-5 py-4 text-base outline-none transition focus:border-accent focus:bg-white";

  return (
    <div className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-navy/60 p-3 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
      <div role="dialog" aria-modal="true" aria-labelledby="pilot-title" className="relative w-full max-w-xl overflow-hidden c-card bg-white p-7 shadow-[0_40px_90px_-30px_rgba(43,11,23,0.8)] sm:p-10">
        <Arch className="absolute -bottom-12 -right-12 size-44 rotate-[270deg] text-accent/[0.06]" />
        <button type="button" aria-label="Cerrar" onClick={() => setOpen(false)} className="c-tick absolute right-5 top-5 grid size-10 place-items-center text-xl text-slate-blue hover:bg-mist">
          ✕
        </button>

        <div className="relative">
          <Image src="/img/logo-negro.png" alt="Arca" width={791} height={215} className="h-7 w-auto" />
          {step < STEPS ? (
            <>
              <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-slate-blue">Paso {step + 1} de {STEPS}</p>
              <div className="mt-2 flex gap-1.5" aria-hidden>
                {Array.from({ length: STEPS }).map((_, n) => (
                  <span key={n} className={`h-1.5 flex-1 rounded-full ${n <= step ? "bg-accent" : "bg-edge"}`} />
                ))}
              </div>
            </>
          ) : null}

          {step === 0 && (
            <div>
              <h2 id="pilot-title" className="mt-5 text-3xl font-extrabold tracking-tight">¿Con quién hablamos?</h2>
              <p className="mt-2 text-slate-blue">Te escribimos para coordinar una conversación de 20 minutos.</p>
              <label className="mt-6 block font-semibold">Tu nombre
                <input ref={first} className={input} value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="María Rodríguez" />
              </label>
              <label className="mt-4 block font-semibold">Tu puesto <span className="font-normal text-slate-blue">(opcional)</span>
                <input className={input} value={f.role} onChange={(e) => set("role", e.target.value)} placeholder="Directora de programas" />
              </label>
            </div>
          )}

          {step === 1 && (
            <div>
              <h2 id="pilot-title" className="mt-5 text-3xl font-extrabold tracking-tight">¿Qué fondo querés cuidar?</h2>
              <label className="mt-6 block font-semibold">Organización
                <input ref={first} className={input} value={f.org} onChange={(e) => set("org", e.target.value)} placeholder="Fundación Raíces" />
              </label>
              <p className="mt-5 font-semibold">¿Qué tipo de organización es?</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {TYPES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => set("type", t)}
                    aria-pressed={f.type === t}
                    className={`c-tick border px-4 py-2.5 text-sm font-semibold transition ${f.type === t ? "border-accent bg-accent text-white" : "border-edge bg-white hover:border-accent"}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <h2 id="pilot-title" className="mt-5 text-3xl font-extrabold tracking-tight">¿Cómo te contactamos?</h2>
              <label className="mt-6 block font-semibold">Correo o WhatsApp
                <input ref={first} className={input} value={f.contact} onChange={(e) => set("contact", e.target.value)} placeholder="correo@organizacion.org" />
              </label>
              <label className="mt-4 block font-semibold">¿Algo que debamos saber? <span className="font-normal text-slate-blue">(opcional)</span>
                <textarea className={`${input} min-h-24 resize-none`} value={f.note} onChange={(e) => set("note", e.target.value)} placeholder="Por ejemplo, el monto o el programa que querés supervisar." />
              </label>
            </div>
          )}

          {step === STEPS && (
            <div className="pb-4 text-center">
              <span className="c-tick mx-auto mt-6 grid size-14 place-items-center bg-accent text-2xl text-white">✓</span>
              <h2 id="pilot-title" className="mt-5 text-3xl font-extrabold tracking-tight">Casi listo</h2>
              <p className="mx-auto mt-3 max-w-sm text-slate-blue">Se abrió tu programa de correo con el mensaje listo. Solo falta enviarlo. Si no se abrió, escribinos a <b className="text-ink">{CONTACT_EMAIL}</b>.</p>
              <button type="button" onClick={() => { setOpen(false); setStep(0); }} className="c-btn btn-premium mt-7 px-6 py-3.5 font-semibold text-white">Cerrar</button>
            </div>
          )}

          {step < STEPS && (
            <div className="mt-8 flex items-center justify-between gap-3">
              {step > 0 ? (
                <button type="button" onClick={() => setStep(step - 1)} className="c-btn px-4 py-3 font-semibold text-slate-blue hover:bg-mist">Atrás</button>
              ) : <span />}
              <button
                type="button"
                disabled={!valid}
                onClick={() => (step === STEPS - 1 ? send() : setStep(step + 1))}
                className="c-btn btn-premium px-7 py-3.5 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                {step === STEPS - 1 ? "Enviar" : "Siguiente →"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
