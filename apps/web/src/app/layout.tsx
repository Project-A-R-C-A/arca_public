import type { Metadata } from "next";
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import { Suspense, type ReactNode } from "react";

import { LocaleProvider } from "@/components/i18n-provider";
import { getLocale } from "@/lib/i18n-server";

import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Arca · Que cada colón se gaste en lo aprobado",
  description:
    "Arca ata cada colón a un fin, un plazo y proveedores autorizados. Los pagos que no cumplen se frenan antes de salir y cualquiera puede ver cómo se usó el dinero.",
};

async function LocaleRoot({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  return <LocaleProvider initialLocale={locale}>{children}</LocaleProvider>;
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" data-scroll-behavior="smooth" className={`${geistSans.variable} ${geistMono.variable} ${bricolage.variable} h-full antialiased`}>
      <body className="min-h-full">
        <Suspense fallback={<LocaleProvider initialLocale="es">{children}</LocaleProvider>}>
          <LocaleRoot>{children}</LocaleRoot>
        </Suspense>
      </body>
    </html>
  );
}
