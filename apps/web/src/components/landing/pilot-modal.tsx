"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { CONTACT_EMAIL } from "@/lib/contact";

import { Letters } from "../letters";
import { Arch } from "./shapes";

const TYPES = ["Cooperación internacional", "ONG o fundación", "Gobierno local", "Ente que transfiere fondos", "Otro"];
const STEPS = 3;

/**
 * Formulario por pasos para pedir un piloto. Se abre desde cualquier elemento
 * con el atributo data-pilot. No hay servidor: al final arma un correo.
 */
export function PilotModal() {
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

  const input = "campo mt-2";

  return (
    <div className={`modal-fondo ${closing ? "sale" : ""}`} onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div role="dialog" aria-modal="true" aria-labelledby="pilot-title" className="modal overflow-hidden sm:p-9">
        <Arch className="absolute -bottom-12 -right-12 size-44 rotate-[270deg] text-accent/[0.06]" />
        <button type="button" aria-label="Cerrar" onClick={close} className="absolute right-5 top-5 grid size-10 place-items-center rounded-[13px] bg-mist text-lg text-slate-blue transition hover:text-accent">
          ✕
        </button>

        <div className="relative">
          <Image src="/img/logo-negro.png" alt="Arca" width={791} height={215} className="h-7 w-auto" />
          {step < STEPS ? (
            <>
              <div className="mt-6 flex gap-1.5" aria-label={`Paso ${step + 1} de ${STEPS}`}>
                {Array.from({ length: STEPS }).map((_, n) => (
                  <span key={n} className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${n <= step ? "bg-accent" : "bg-edge"}`} />
                ))}
              </div>
            </>
          ) : null}

          {step === 0 && (
            <div className="paso">
              <Letters key="¿Con quién hablamos?" id="pilot-title" className="mt-5 text-2xl font-extrabold tracking-tight sm:text-3xl" text="¿Con quién hablamos?" />
                            <label className="lab mt-6">Tu nombre
                <input ref={first} className={input} value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="María Rodríguez" />
              </label>
              <label className="lab mt-4">Tu puesto <span className="font-normal text-slate-blue">(opcional)</span>
                <input className={input} value={f.role} onChange={(e) => set("role", e.target.value)} placeholder="Directora de programas" />
              </label>
            </div>
          )}

          {step === 1 && (
            <div className="paso">
              <Letters key="¿Qué fondo querés cuidar?" id="pilot-title" className="mt-5 text-2xl font-extrabold tracking-tight sm:text-3xl" text="¿Qué fondo querés cuidar?" />
              <label className="lab mt-6">Organización
                <input ref={first} className={input} value={f.org} onChange={(e) => set("org", e.target.value)} placeholder="Fundación Raíces" />
              </label>
              <p className="lab mt-5">Tipo</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {TYPES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => set("type", t)}
                    aria-pressed={f.type === t}
                    className={`rounded-xl border-[1.5px] px-3.5 py-2.5 text-sm font-semibold transition ${f.type === t ? "border-accent bg-accent text-white" : "border-edge bg-white hover:border-accent"}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="paso">
              <Letters key="¿Cómo te contactamos?" id="pilot-title" className="mt-5 text-2xl font-extrabold tracking-tight sm:text-3xl" text="¿Cómo te contactamos?" />
              <label className="lab mt-6">Correo o WhatsApp
                <input ref={first} className={input} value={f.contact} onChange={(e) => set("contact", e.target.value)} placeholder="correo@organizacion.org" />
              </label>
              <label className="lab mt-4">Nota <span className="font-normal">(opcional)</span>
                <textarea className={`${input} min-h-24 resize-none`} value={f.note} onChange={(e) => set("note", e.target.value)} placeholder="Monto o programa" />
              </label>
            </div>
          )}

          {step === STEPS && (
            <div className="paso pb-4 text-center">
              <span className="c-tick mx-auto mt-6 grid size-14 place-items-center bg-accent text-2xl text-white">✓</span>
              <Letters key="Casi listo" id="pilot-title" className="mt-5 text-2xl font-extrabold tracking-tight sm:text-3xl" text="Casi listo" />
              <p className="mx-auto mt-3 max-w-sm text-slate-blue">Solo falta enviar el correo. Si no se abrió:  <b className="text-ink">{CONTACT_EMAIL}</b>.</p>
              <button type="button" onClick={() => { close(); setStep(0); }} className="btn mt-7">Cerrar</button>
            </div>
          )}

          {step < STEPS && (
            <div className="mt-8 flex items-center justify-between gap-3">
              {step > 0 ? (
                <button type="button" onClick={() => setStep(step - 1)} className="btn btn-sec">Atrás</button>
              ) : <span />}
              <button
                type="button"
                disabled={!valid}
                onClick={() => (step === STEPS - 1 ? send() : setStep(step + 1))}
                className="btn px-6"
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
