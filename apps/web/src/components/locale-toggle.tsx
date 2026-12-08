"use client";

import { useLocale } from "./i18n-provider";

/** Compact ES / EN language switcher pill. */
export function LocaleToggle({ variant = "light" }: { variant?: "light" | "ghost" }) {
  const { locale, setLocale, isPending } = useLocale();
  const base =
    variant === "ghost"
      ? "inline-flex items-center rounded-full border border-edge bg-white/90 p-0.5 text-[11.5px] font-bold backdrop-blur"
      : "inline-flex h-8 items-center rounded-full border border-edge bg-mist p-0.5 text-[11.5px] font-bold";

  return (
    <div
      role="group"
      aria-label={locale === "en" ? "Language" : "Idioma"}
      className={`${base} ${isPending ? "opacity-75" : ""}`}
    >
      {(["es", "en"] as const).map((code) => {
        const active = locale === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => setLocale(code)}
            aria-pressed={active}
            className={`rounded-full px-2.5 py-1 uppercase tracking-wide transition-colors ${
              active ? "bg-accent text-white shadow-xs" : "text-slate-blue hover:text-ink-blue"
            }`}
          >
            {code}
          </button>
        );
      })}
    </div>
  );
}
