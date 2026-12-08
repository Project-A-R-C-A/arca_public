"use client";

import { useLocale } from "@/components/i18n-provider";

/** Título cuyas letras entran una tras otra con desenfoque (misma idea que el titular de Vyxa). */
export function Letters({
  text,
  es,
  en,
  id,
  className,
}: {
  text?: string;
  es?: string;
  en?: string;
  id?: string;
  className?: string;
}) {
  const { locale } = useLocale();
  const content = text ?? (locale === "en" ? (en ?? es ?? "") : (es ?? en ?? ""));
  return (
    <h2 id={id} className={className} aria-label={content}>
      {content.split(" ").map((w, i) => (
        <span key={i} aria-hidden className="inline-block whitespace-nowrap">
          {Array.from(w).map((ch, n) => (
            <span key={n} className="letter" style={{ "--i": i * 4 + n } as React.CSSProperties}>{ch}</span>
          ))}
          {" "}
        </span>
      ))}
    </h2>
  );
}
