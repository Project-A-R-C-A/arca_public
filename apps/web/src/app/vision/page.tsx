import { Suspense } from "react";

import { SiteFooter } from "@/components/site-footer";
import { T } from "@/components/t";
import { ButtonLink, Card, Loading } from "@/components/ui";
import { liveChainState } from "@/lib/chain";
import { crcShort, paidAmount } from "@/lib/format";

async function LiveStats() {
  const s = await liveChainState();
  const total = s.budgets.reduce((a, b) => a + b.total, 0);
  const paid = s.expenses.reduce((a, e) => a + paidAmount(e), 0);
  const blocked = s.expenses.filter((e) => e.status === "Rejected").length;
  return (
    <div className="grid gap-4 sm:grid-cols-4">
      <Card>
        <p className="text-[11px] font-extrabold uppercase tracking-[0.05em] text-muted">
          <T es="Presupuesto bajo control" en="Budget under control" />
        </p>
        <p className="mt-1 text-xl font-extrabold tracking-[-0.02em] tabular-nums text-ink sm:text-2xl">{crcShort(total)}</p>
        <p className="mt-1 text-xs text-muted">
          <T
            es={`${s.budgets.length} ${s.budgets.length === 1 ? "presupuesto" : "presupuestos"}`}
            en={`${s.budgets.length} ${s.budgets.length === 1 ? "budget" : "budgets"}`}
          />
        </p>
      </Card>
      <Card>
        <p className="text-[11px] font-extrabold uppercase tracking-[0.05em] text-muted">
          <T es="Pagado a proveedores" en="Paid to suppliers" />
        </p>
        <p className="mt-1 text-xl font-extrabold tracking-[-0.02em] tabular-nums text-ink sm:text-2xl">{crcShort(paid)}</p>
        <p className="mt-1 text-xs text-muted">
          <T es="con su transacción en Stellar" en="with on-chain Stellar proof" />
        </p>
      </Card>
      <Card>
        <p className="text-[11px] font-extrabold uppercase tracking-[0.05em] text-muted">
          <T es="Solicitudes registradas" en="Recorded requests" />
        </p>
        <p className="mt-1 text-xl font-extrabold tracking-[-0.02em] tabular-nums text-ink sm:text-2xl">{String(s.expenses.length)}</p>
      </Card>
      <Card>
        <p className="text-[11px] font-extrabold uppercase tracking-[0.05em] text-muted">
          <T es="Gastos detenidos" en="Expenses stopped" />
        </p>
        <p className="mt-1 text-xl font-extrabold tracking-[-0.02em] tabular-nums text-ink sm:text-2xl">{String(blocked)}</p>
        <p className="mt-1 text-xs text-muted">
          <T es="por la revisión con riesgo" en="by risk review" />
        </p>
      </Card>
    </div>
  );
}

const STEPS = [
  {
    titleEs: "1. Presupuesto en partidas",
    titleEn: "1. Line-item budget",
    descEs: "El financiador crea el presupuesto con sus partidas, montos y vencimiento. El fiscalizador lo aprueba.",
    descEn: "The funder creates the budget with line items, amounts, and expiration. Oversight approves it.",
  },
  {
    titleEs: "2. Solicitud con factura",
    titleEn: "2. Invoice-backed request",
    descEs: "El ejecutor pide un pago a un proveedor contra una partida. Se registra la huella de la factura.",
    descEn: "The executor requests a supplier payment against a budget line, recording the invoice hash.",
  },
  {
    titleEs: "3. Control preventivo",
    titleEn: "3. Preventive enforcement",
    descEs: "El contrato rechaza el pago si falta saldo, el proveedor no está autorizado, el presupuesto venció o la factura se repite.",
    descEn: "The contract rejects payments if funds are short, the supplier is unauthorized, the budget expired, or the invoice is reused.",
  },
  {
    titleEs: "4. Riesgo con IA",
    titleEn: "4. AI risk scoring",
    descEs: "Cada solicitud recibe un puntaje. Si el riesgo es alto, aprobar exige una justificación que queda en la cadena.",
    descEn: "Every request receives a risk score. High-risk approvals require a written justification recorded on-chain.",
  },
  {
    titleEs: "5. Pago en Stellar",
    titleEn: "5. Stellar settlement",
    descEs: "El contrato le paga al proveedor el 90 % con un activo de Stellar. Cualquiera puede verificar la transacción.",
    descEn: "The contract pays the supplier 90% via a Stellar asset. Anyone can independently verify the transaction.",
  },
  {
    titleEs: "6. Acta de recepción",
    titleEn: "6. Delivery sign-off",
    descEs: "El 10 % queda retenido hasta que la institución firma el acta de recepción. Si la entrega falla, el fiscalizador no lo libera.",
    descEn: "The remaining 10% is held until the institution signs the delivery receipt. If delivery fails, oversight withholds release.",
  },
];

const CUSTOMERS = [
  {
    titleEs: "Cooperación internacional",
    titleEn: "International cooperation",
    descEs: "Fondos de donantes que se ejecutan por medio de ONG o gobiernos locales.",
    descEn: "Donor funds executed through NGOs or local governments.",
  },
  {
    titleEs: "Fundaciones y ONG",
    titleEn: "Foundations & NGOs",
    descEs: "Demostrarle al donante que cada colón se usó como se prometió.",
    descEn: "Prove to donors that every colón was used as promised.",
  },
  {
    titleEs: "Gobiernos locales",
    titleEn: "Local governments",
    descEs: "Transferencias con fin específico, con la liquidación ya hecha.",
    descEn: "Earmarked transfers with reconciliation built in from day one.",
  },
  {
    titleEs: "Entes que transfieren fondos",
    titleEn: "Grant-making agencies",
    descEs: "Hacienda, fideicomisos y programas sociales que supervisan a cientos de ejecutores.",
    descEn: "Treasuries, trusts, and social programs overseeing hundreds of executors.",
  },
  {
    titleEs: "Órganos de control",
    titleEn: "Oversight bodies",
    descEs: "Alertas antes del pago en lugar de auditorías meses después.",
    descEn: "Pre-payment alerts instead of post-mortem audits months later.",
  },
  {
    titleEs: "Ciudadanía",
    titleEn: "Citizens",
    descEs: "Explorador público para seguir el dinero, sin registrarse.",
    descEn: "A public explorer to follow the money—no sign-up required.",
  },
];

export default function Vision() {
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="mx-auto w-full max-w-6xl flex-1 space-y-14 px-4 py-10">
      <section className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-wider text-brand">
          <T es="Presupuestos programables sobre Stellar" en="Programmable budgets on Stellar" />
        </p>
        <h1 className="mt-3 text-4xl font-semibold leading-tight tracking-tight text-ink sm:text-5xl">
          <T
            es="El dinero entregado para un fin solo puede gastarse en ese fin."
            en="Funds granted for a purpose can only be spent on that purpose."
          />
        </h1>
        <p className="mt-4 text-lg text-muted">
          <T
            es="Arca ata cada colón a una partida, un plazo y proveedores autorizados. El contrato bloquea lo que rompe las reglas, la IA marca lo que hay que revisar y cualquier persona puede verificar el pago en la cadena."
            en="Arca binds every colón to a budget line, a deadline, and authorized suppliers. The smart contract blocks rule violations, AI flags anomalies for review, and anyone can verify every payment on-chain."
          />
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink href="/explorar">
            <T es="Seguir el dinero" en="Follow the money" />
          </ButtonLink>
          <ButtonLink href="/fiscalizador" variant="ghost">
            <T es="Entrar como fiscalizador" en="Enter as oversight" />
          </ButtonLink>
          <ButtonLink href="/ejecutor/muni" variant="ghost">
            <T es="Entrar como municipalidad" en="Enter as municipality" />
          </ButtonLink>
        </div>
      </section>

      <Suspense fallback={<Loading />}>
        <LiveStats />
      </Suspense>

      <section>
        <h2 className="text-xl font-semibold text-ink">
          <T es="Cómo funciona" en="How it works" />
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-5">
          {STEPS.map((s) => (
            <Card key={s.titleEs}>
              <p className="font-medium text-ink">
                <T es={s.titleEs} en={s.titleEn} />
              </p>
              <p className="mt-2 text-sm text-muted">
                <T es={s.descEs} en={s.descEn} />
              </p>
            </Card>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold text-ink">
          <T es="Para quién es" en="Who it's for" />
        </h2>
        <p className="mt-1 text-muted">
          <T
            es="Para cualquiera que entrega dinero con condiciones o tiene que rendir cuentas de él."
            en="For anyone disbursing conditional funds or accountable for how they are spent."
          />
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CUSTOMERS.map((c) => (
            <Card key={c.titleEs}>
              <p className="font-medium text-ink">
                <T es={c.titleEs} en={c.titleEn} />
              </p>
              <p className="mt-1 text-sm text-muted">
                <T es={c.descEs} en={c.descEn} />
              </p>
            </Card>
          ))}
        </div>
      </section>
      </div>
      <SiteFooter />
    </div>
  );
}
