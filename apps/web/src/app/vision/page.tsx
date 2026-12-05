import { Suspense } from "react";

import { ButtonLink, Card, Loading, Stat } from "@/components/ui";
import { liveChainState } from "@/lib/chain";
import { crcShort, paidAmount } from "@/lib/format";

async function LiveStats() {
  const s = await liveChainState();
  const total = s.budgets.reduce((a, b) => a + b.total, 0);
  const paid = s.expenses.reduce((a, e) => a + paidAmount(e), 0);
  const blocked = s.expenses.filter((e) => e.status === "Rejected").length;
  return (
    <div className="grid gap-4 sm:grid-cols-4">
      <Stat label="Presupuesto bajo control" value={crcShort(total)} hint={`${s.budgets.length} presupuestos`} />
      <Stat label="Pagado a proveedores" value={crcShort(paid)} hint="con su transacción en Stellar" />
      <Stat label="Solicitudes registradas" value={String(s.expenses.length)} />
      <Stat label="Gastos detenidos" value={String(blocked)} hint="por la revisión con riesgo" />
    </div>
  );
}

const STEPS = [
  ["1. Presupuesto en partidas", "El financiador crea el presupuesto con sus partidas, montos y vencimiento. El fiscalizador lo aprueba."],
  ["2. Solicitud con factura", "El ejecutor pide un pago a un proveedor contra una partida. Se registra la huella de la factura."],
  ["3. Control preventivo", "El contrato rechaza el pago si falta saldo, el proveedor no está autorizado, el presupuesto venció o la factura se repite."],
  ["4. Riesgo con IA", "Cada solicitud recibe un puntaje. Si el riesgo es alto, aprobar exige una justificación que queda en la cadena."],
  ["5. Pago en Stellar", "El contrato le paga al proveedor el 90 % con un activo de Stellar. Cualquiera puede verificar la transacción."],
  ["6. Acta de recepción", "El 10 % queda retenido hasta que la institución firma el acta de recepción. Si la entrega falla, el fiscalizador no lo libera."],
];

const CUSTOMERS = [
  ["Cooperación internacional", "Fondos de donantes que se ejecutan por medio de ONG o gobiernos locales."],
  ["Fundaciones y ONG", "Demostrarle al donante que cada colón se usó como se prometió."],
  ["Gobiernos locales", "Transferencias con fin específico, con la liquidación ya hecha."],
  ["Entes que transfieren fondos", "Hacienda, fideicomisos y programas sociales que supervisan a cientos de ejecutores."],
  ["Órganos de control", "Alertas antes del pago en lugar de auditorías meses después."],
  ["Ciudadanía", "Explorador público para seguir el dinero, sin registrarse."],
];

export default function Vision() {
  return (
    <div className="space-y-14">
      <section className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-wider text-brand">Presupuestos programables sobre Stellar</p>
        <h1 className="mt-3 text-4xl font-semibold leading-tight tracking-tight text-ink sm:text-5xl">
          El dinero entregado para un fin solo puede gastarse en ese fin.
        </h1>
        <p className="mt-4 text-lg text-muted">
          Aerarium ata cada colón a una partida, un plazo y proveedores autorizados. El contrato bloquea lo que rompe las reglas, la IA
          marca lo que hay que revisar y cualquier persona puede verificar el pago en la cadena.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink href="/explorar">Seguir el dinero</ButtonLink>
          <ButtonLink href="/fiscalizador" variant="ghost">Entrar como fiscalizador</ButtonLink>
          <ButtonLink href="/ejecutor/muni" variant="ghost">Entrar como municipalidad</ButtonLink>
        </div>
      </section>

      <Suspense fallback={<Loading />}>
        <LiveStats />
      </Suspense>

      <section>
        <h2 className="text-xl font-semibold text-ink">Cómo funciona</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-5">
          {STEPS.map(([t, d]) => (
            <Card key={t}>
              <p className="font-medium text-ink">{t}</p>
              <p className="mt-2 text-sm text-muted">{d}</p>
            </Card>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold text-ink">Para quién es</h2>
        <p className="mt-1 text-muted">Para cualquiera que entrega dinero con condiciones o tiene que rendir cuentas de él.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CUSTOMERS.map(([t, d]) => (
            <Card key={t}>
              <p className="font-medium text-ink">{t}</p>
              <p className="mt-1 text-sm text-muted">{d}</p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
