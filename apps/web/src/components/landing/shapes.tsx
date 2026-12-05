import type { CSSProperties } from "react";

/** Figuras de marca: el arco viene de la "a" del logo de Arca. Aparecen con un pequeño giro. */
type P = { className?: string; color: string; i?: number };
const pop = (i = 0) => ({ "--i": i }) as CSSProperties;

export function QuarterArch({ className = "", color, i }: P) {
  return (
    <svg aria-hidden viewBox="0 0 100 100" className={`shape-pop ${className}`} style={pop(i)}>
      <path d="M0 100 A100 100 0 0 1 100 0 L100 38 A62 62 0 0 0 38 100 Z" fill={color} />
    </svg>
  );
}

export function Arch({ className = "", color, i }: P) {
  return (
    <svg aria-hidden viewBox="0 0 100 50" className={`shape-pop ${className}`} style={pop(i)}>
      <path d="M0 50 A50 50 0 0 1 100 50 L74 50 A24 24 0 0 0 26 50 Z" fill={color} />
    </svg>
  );
}

export function Dot({ className = "", color, i }: P) {
  return (
    <svg aria-hidden viewBox="0 0 10 10" className={`shape-pop ${className}`} style={pop(i)}>
      <circle cx="5" cy="5" r="5" fill={color} />
    </svg>
  );
}
