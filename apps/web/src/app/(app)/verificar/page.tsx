import { T } from "@/components/t";
import { Card, PageHeader } from "@/components/ui";
import { VerifyForm } from "@/components/verify-form";
import { dep } from "@/lib/chain";
import { addrUrl } from "@/lib/format";

export default function VerificarPage() {
  return (
    <>
      <PageHeader eyebrow={<T es="Público" en="Public" />} title={<T es="Verificar una factura o un acta" en="Verify an invoice or delivery receipt" />}>
        <T
          es="Cualquier persona puede comprobar si un documento es el mismo que se usó para un pago. Si le cambiaron una coma, la huella ya no coincide."
          en="Anyone can verify whether a document is the exact one used for a payment. Even a single altered character changes the fingerprint."
        />
      </PageHeader>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <VerifyForm />
        </div>
        <Card className="h-fit text-sm lg:col-span-2">
          <h2 className="font-semibold text-ink">
            <T es="Cómo funciona" en="How it works" />
          </h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted">
            <li>
              <T
                es="Tu navegador calcula la huella SHA-256 del archivo."
                en="Your browser computes the file's SHA-256 fingerprint."
              />
            </li>
            <li>
              <T
                es="Se pregunta al contrato si esa huella está registrada."
                en="The contract is queried to see if that fingerprint is registered."
              />
            </li>
            <li>
              <T
                es="El contrato responde con el gasto al que pertenece, o con nada."
                en="The contract returns the expense it belongs to, or nothing."
              />
            </li>
          </ol>
          <p className="mt-3 text-muted">
            <T es="La consulta va directo al " en="The query goes straight to the " />
            <a className="text-brand underline" href={addrUrl(dep.contractId)} target="_blank" rel="noreferrer">
              <T es="contrato en Stellar" en="Stellar contract" />
            </a>
            <T es=". No depende de nuestra base de datos." en=". It does not depend on our database." />
          </p>
        </Card>
      </div>
    </>
  );
}
