import { SiteFooter } from "@/components/site-footer";
import { LandingNav } from "@/components/site-header";
import { T } from "@/components/t";

export default function LandingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-col">
      <div className="bg-ink px-4 py-1.5 text-center text-xs text-white/80">
        <T
          es="Versión de demostración · instituciones, proveedores y montos ficticios"
          en="Demo version · fictional institutions, suppliers, and amounts"
        />
      </div>
      <LandingNav />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">{children}</main>
      <SiteFooter />
    </div>
  );
}
