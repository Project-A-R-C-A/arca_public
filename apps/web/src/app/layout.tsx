import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";

import { SiteHeader } from "@/components/site-header";

import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Arca · Presupuestos programables sobre Stellar",
  description:
    "El dinero entregado con un fin solo puede gastarse en ese fin: control preventivo, fiscalización con IA y transparencia verificable en Stellar.",
};


export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${geistSans.variable} ${geistMono.variable} ${jakarta.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <div className="bg-ink px-4 py-1.5 text-center text-xs text-white/80">
          Demo en Stellar Testnet · instituciones y proveedores ficticios · el CRC es un colón de prueba
        </div>
        <Suspense fallback={<div className="h-[4.5rem] border-b border-edge bg-white" />}>
          <SiteHeader />
        </Suspense>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">{children}</main>
        <footer className="border-t border-line py-6 text-center text-xs text-muted">
          Arca · Pura Vida Hackathon 2026 ·{" "}
          <a className="hover:text-brand" href="https://github.com/Project-A-R-C-A/arca_public">código abierto</a>
        </footer>
      </body>
    </html>
  );
}
