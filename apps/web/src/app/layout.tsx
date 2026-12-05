import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";

import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Aerarium · Presupuestos programables sobre Stellar",
  description:
    "El dinero entregado con un fin solo puede gastarse en ese fin: control preventivo, fiscalización con IA y transparencia verificable en Stellar.",
};

const NAV = [
  { href: "/explorar", label: "Explorador público" },
  { href: "/financiador/autoridad", label: "Financiador" },
  { href: "/fiscalizador", label: "Fiscalizador" },
  { href: "/ejecutor/muni", label: "Municipalidad" },
  { href: "/ejecutor/ong", label: "ONG" },
  { href: "/proveedor", label: "Proveedor" },
  { href: "/reportes", label: "Reportes" },
  { href: "/verificar", label: "Verificar factura" },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <div className="bg-ink px-4 py-1.5 text-center text-xs text-white/80">
          Demo en Stellar Testnet · instituciones y proveedores ficticios · el CRC es un colón de prueba
        </div>
        <header className="border-b border-line bg-white">
          <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
            <Link href="/" className="mr-4 text-lg font-semibold tracking-tight text-ink">
              Aerarium
            </Link>
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="text-sm text-muted hover:text-brand">
                {n.label}
              </Link>
            ))}
          </nav>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">{children}</main>
        <footer className="border-t border-line py-6 text-center text-xs text-muted">
          Aerarium · Pura Vida Hackathon 2026 ·{" "}
          <a className="hover:text-brand" href="https://github.com/Project-A-R-C-A/arca_public">código abierto</a>
        </footer>
      </body>
    </html>
  );
}
