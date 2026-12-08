"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Frase que cambia cada pocos segundos. Cada letra entra con un desenfoque,
 * una tras otra, y el ancho se acomoda suave (misma idea que el titular de Vyxa).
 */
export function RotatingText({ phrases, interval = 2800 }: { phrases: string[]; interval?: number }) {
  const [i, setI] = useState(0);
  const [width, setWidth] = useState<number>();
  const measure = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setI((n) => (n + 1) % phrases.length), interval);
    return () => window.clearInterval(id);
  }, [phrases.length, interval]);

  useEffect(() => {
    const m = () => {
      if (measure.current) setWidth(measure.current.offsetWidth);
    };
    m();
    window.addEventListener("resize", m);
    void document.fonts?.ready.then(m);
    return () => window.removeEventListener("resize", m);
  }, [i]);

  const phrase = phrases[i];
  return (
    <span
      className="relative inline-block text-left align-bottom transition-[width] duration-500 ease-out"
      style={width ? { width } : undefined}
    >
      <span ref={measure} aria-hidden className="invisible absolute left-0 top-0 whitespace-nowrap">
        {phrase}
      </span>
      <span key={i} className="whitespace-nowrap" aria-label={phrase}>
        {Array.from(phrase).map((ch, n) => (
          <span key={n} aria-hidden className="letter" style={{ "--i": n } as React.CSSProperties}>
            {ch === " " ? " " : ch}
          </span>
        ))}
      </span>
    </span>
  );
}
