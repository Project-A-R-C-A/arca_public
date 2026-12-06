import type { CSSProperties } from "react";

/** Arco de la "a" del logo de Arca, como figura de marca. Usa currentColor. */
export function Arch({ className = "", i = 0 }: { className?: string; i?: number }) {
  return (
    <svg aria-hidden viewBox="0 0 100 100" className={`shape-pop pointer-events-none ${className}`} style={{ "--i": i } as CSSProperties} fill="currentColor">
      <path d="M0 100 A100 100 0 0 1 100 0 L100 38 A62 62 0 0 0 38 100 Z" />
    </svg>
  );
}
