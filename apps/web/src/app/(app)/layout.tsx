import { AppShell } from "@/components/app-shell";

/** Estructura de la aplicación: barra lateral + barra superior (como Vyxa). */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
