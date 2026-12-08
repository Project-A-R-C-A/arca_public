import { Suspense } from "react";

import { RegisterActorForm, RevokeActorButton } from "@/components/admin-forms";
import { FiscalTabs } from "@/components/fiscal-tabs";
import { ActorName, Card, Loading, PageHeader } from "@/components/ui";
import { liveChainState } from "@/lib/chain";
import { crcShort } from "@/lib/format";
import type { Actor } from "@/lib/types";

const GROUPS: { role: Actor["role"]; title: string }[] = [
  { role: "Authority", title: "Financiadores" },
  { role: "Institution", title: "Instituciones ejecutoras" },
  { role: "Supplier", title: "Proveedores" },
];

async function Actors() {
  const s = await liveChainState();
  const all = Object.values(s.actors);
  return (
    <div className="space-y-6">
      {GROUPS.map((g) => {
        const list = all.filter((a) => a.role === g.role);
        return (
          <Card key={g.role}>
            <h2 className="font-semibold text-ink">{g.title} ({list.length})</h2>
            <ul className="mt-3 divide-y divide-line">
              {list.map((a) => (
                <li key={a.address} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <ActorName actor={a} address={a.address} />
                    <p className="text-xs text-muted">
                      Céd. {a.legalId}
                      {g.role === "Supplier" && ` · cobró ${crcShort(s.balances[a.address] ?? 0)}`}
                    </p>
                  </div>
                  {a.active ? (
                    <RevokeActorButton address={a.address} name={a.name} />
                  ) : (
                    <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600">Inhabilitado</span>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        );
      })}
    </div>
  );
}

export default function ActoresPage() {
  return (
    <>
      <PageHeader eyebrow="Órgano fiscalizador" title="Registro de actores">
        Solo quien está registrado puede crear presupuestos, ejecutarlos o cobrar. Inhabilitar a un proveedor bloquea en el
        contrato cualquier pago nuevo a esa cuenta.
      </PageHeader>
      <FiscalTabs active="actores" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <Suspense fallback={<Loading />}>
            <Actors />
          </Suspense>
        </div>
        <Card className="h-fit lg:col-span-2">
          <h2 className="mb-4 font-semibold text-ink">Registrar actor</h2>
          <RegisterActorForm />
        </Card>
      </div>
    </>
  );
}
