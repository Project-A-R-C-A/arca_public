import { LandingNav } from "@/components/site-header";

export default function LandingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-col">
      <div className="bg-ink px-4 py-1.5 text-center text-xs text-white/80">
        Versión de demostración · instituciones, proveedores y montos ficticios
      </div>
      <LandingNav />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">{children}</main>
      <footer className="border-t border-line py-6 text-center text-xs text-muted">
        Arca · Hecho en Costa Rica · Pura Vida Hackathon 2026
      </footer>
    </div>
  );
}
