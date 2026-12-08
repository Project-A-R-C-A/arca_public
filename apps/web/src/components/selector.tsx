"use client";

import { useEffect, useId, useRef, useState } from "react";

import { pick } from "@/lib/i18n";

import { useLocale } from "./i18n-provider";

export interface Opcion { value: string; label: string; hint?: string }

/** Selector propio (nunca <select> nativo, como en Vyxa). Envía su valor con un input escondido. */
export function Selector({ name, options, value, onChange, label }: {
  name?: string; options: Opcion[]; value: string; onChange: (v: string) => void; label: string;
}) {
  const { locale } = useLocale();
  const [open, setOpen] = useState(false);
  const [hv, setHv] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const id = useId();
  const sel = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    setHv(Math.max(0, options.findIndex((o) => o.value === value)));
    const fuera = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", fuera);
    return () => document.removeEventListener("mousedown", fuera);
  }, [open, options, value]);

  function tecla(e: React.KeyboardEvent) {
    if (e.key === "Escape") return setOpen(false);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return setOpen(true);
      setHv((h) => (h + (e.key === "ArrowDown" ? 1 : -1) + options.length) % options.length);
    }
    if ((e.key === "Enter" || e.key === " ") && open) {
      e.preventDefault();
      onChange(options[hv].value);
      setOpen(false);
    }
  }

  return (
    <div ref={box} className="relative">
      <span id={id} className="lab">{label}</span>
      {name && <input type="hidden" name={name} value={value} />}
      <button type="button" aria-haspopup="listbox" aria-expanded={open} aria-labelledby={id} onClick={() => setOpen(!open)} onKeyDown={tecla} className="campo flex items-center gap-2 pr-10">
        <span className="min-w-0 flex-1 truncate">{sel?.label ?? pick(locale, "Elegir…", "Select…")}</span>
        <svg aria-hidden viewBox="0 0 24 24" className={`absolute right-4 size-4 text-muted transition-transform ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {open && (
        <div role="listbox" aria-labelledby={id} className="lista">
          {options.map((o, i) => (
            <button key={o.value} type="button" role="option" aria-selected={o.value === value} onMouseEnter={() => setHv(i)} onClick={() => { onChange(o.value); setOpen(false); }} className={`opcion ${o.value === value ? "sel" : i === hv ? "hv" : ""}`}>
              <span className="min-w-0 flex-1 truncate">{o.label}</span>
              {o.hint && <small>{o.hint}</small>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
