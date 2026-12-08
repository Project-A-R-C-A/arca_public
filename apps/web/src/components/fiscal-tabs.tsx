import Link from "next/link";

const TABS = [
  { href: "/fiscalizador", key: "gastos", label: "Gastos por revisar" },
  { href: "/fiscalizador/presupuestos", key: "presupuestos", label: "Presupuestos" },
  { href: "/fiscalizador/actores", key: "actores", label: "Actores" },
] as const;

export function FiscalTabs({ active }: { active: (typeof TABS)[number]["key"] }) {
  return (
    <nav aria-label="Secciones del fiscalizador" className="mb-8 flex gap-1 overflow-x-auto border-b border-line">
      {TABS.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          aria-current={t.key === active ? "page" : undefined}
          className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm ${
            t.key === active ? "border-brand font-medium text-ink" : "border-transparent text-muted hover:text-ink"
          }`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
