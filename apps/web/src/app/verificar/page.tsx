import { VerifyForm } from "@/components/verify-form";
import { Card, PageHeader } from "@/components/ui";
import { dep } from "@/lib/chain";
import { addrUrl } from "@/lib/format";

export default function VerificarPage() {
  return (
    <>
      <PageHeader eyebrow="Público" title="Verificar una factura o un acta">
        Cualquier persona puede comprobar si un documento es el mismo que se usó para un pago. Si le cambiaron una coma, la huella
        ya no coincide.
      </PageHeader>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <VerifyForm />
        </div>
        <Card className="h-fit text-sm lg:col-span-2">
          <h2 className="font-semibold text-ink">Cómo funciona</h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted">
            <li>Tu navegador calcula la huella SHA-256 del archivo.</li>
            <li>Se pregunta al contrato si esa huella está registrada.</li>
            <li>El contrato responde con el gasto al que pertenece, o con nada.</li>
          </ol>
          <p className="mt-3 text-muted">
            La consulta va directo al{" "}
            <a className="text-brand underline" href={addrUrl(dep.contractId)} target="_blank" rel="noreferrer">contrato en Stellar</a>
            . No depende de nuestra base de datos.
          </p>
        </Card>
      </div>
    </>
  );
}
