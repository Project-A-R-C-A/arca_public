"use client";

import Link from "next/link";

import { pick } from "@/lib/i18n";

import { useLocale } from "./i18n-provider";

const TABS = [
  { href: "/fiscalizador", key: "gastos", labelEs: "Gastos por revisar", labelEn: "Expenses to review" },
  { href: "/fiscalizador/presupuestos", key: "presupuestos", labelEs: "Presupuestos", labelEn: "Budgets" },
  { href: "/fiscalizador/actores", key: "actores", labelEs: "Actores", labelEn: "Actors" },
] as const;

export function FiscalTabs({ active }: { active: (typeof TABS)[number]["key"] }) {
  const { locale } = useLocale();
  return (
    <nav
      aria-label={pick(locale, "Secciones del fiscalizador", "Oversight sections")}
      className="mb-8 flex gap-1 overflow-x-auto border-b border-line"
    >
      {TABS.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          aria-current={t.key === active ? "page" : undefined}
          className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm ${
            t.key === active ? "border-brand font-medium text-ink" : "border-transparent text-muted hover:text-ink"
          }`}
        >
          {pick(locale, t.labelEs, t.labelEn)}
        </Link>
      ))}
    </nav>
  );
}
