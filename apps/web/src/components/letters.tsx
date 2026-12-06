/** Título cuyas letras entran una tras otra con desenfoque (misma idea que el titular de Vyxa). */
export function Letters({ text, id, className }: { text: string; id?: string; className?: string }) {
  return (
    <h2 id={id} className={className} aria-label={text}>
      {text.split(" ").map((w, i) => (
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
