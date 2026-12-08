"use client";

import type { ReactNode } from "react";

import { useLocale } from "./i18n-provider";

/** Inline bilingual text helper for Server Components (instant switch, cacheComponents-safe). */
export function T({ es, en }: { es: ReactNode; en: ReactNode }) {
  const { locale } = useLocale();
  return <>{locale === "en" ? en : es}</>;
}
