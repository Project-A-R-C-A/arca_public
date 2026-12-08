// Shared i18n primitives (safe for both Server and Client Components).

export type Locale = "es" | "en";

export const DEFAULT_LOCALE: Locale = "es";
export const LOCALE_COOKIE = "arca_locale";

export function normalizeLocale(value: string | null | undefined): Locale {
  return value === "en" ? "en" : "es";
}

/** Pick the localized value for the active locale. */
export function pick<T>(locale: Locale, es: T, en: T): T {
  return locale === "en" ? en : es;
}

/** Localized role labels shared across AccountMenu, AccountsCard, and forms. */
export function roleLabel(role: string | null | undefined, locale: Locale): string {
  if (!role) return locale === "en" ? "No role" : "Sin rol";
  const map: Record<string, [string, string]> = {
    Admin: ["Fiscalizador", "Oversight"],
    Authority: ["Financiador", "Funder"],
    Institution: ["Ejecutor", "Executor"],
    Supplier: ["Proveedor", "Supplier"],
  };
  const pair = map[role];
  return pair ? (locale === "en" ? pair[1] : pair[0]) : role;
}
