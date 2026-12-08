import { Suspense } from "react";

import { requirePageAccess } from "@/auth";
import { AccountsCard } from "@/components/accounts-card";
import { RegisterActorForm, RevokeActorButton } from "@/components/admin-forms";
import { FiscalTabs } from "@/components/fiscal-tabs";
import { T } from "@/components/t";
import { ActorName, Card, Loading, PageHeader } from "@/components/ui";
import { liveChainState } from "@/lib/chain";
import { crcShort } from "@/lib/format";
import { pick } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";
import type { Actor } from "@/lib/types";

const GROUPS: { role: Actor["role"]; es: string; en: string }[] = [
  { role: "Authority", es: "Financiadores", en: "Funders" },
  { role: "Institution", es: "Instituciones ejecutoras", en: "Executing institutions" },
  { role: "Supplier", es: "Proveedores", en: "Suppliers" },
];

async function Actors() {
  await requirePageAccess("/fiscalizador/actores");
  const [s, locale] = await Promise.all([liveChainState(), getLocale()]);
  const all = Object.values(s.actors);
  return (
    <div className="space-y-6">
      {GROUPS.map((g) => {
        const list = all.filter((a) => a.role === g.role);
        return (
          <Card key={g.role}>
            <h2 className="font-semibold text-ink">
              {pick(locale, g.es, g.en)} ({list.length})
            </h2>
            <ul className="mt-3 divide-y divide-line">
              {list.map((a) => (
                <li key={a.address} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <ActorName actor={a} address={a.address} />
                    <p className="text-xs text-muted">
                      {pick(locale, "Céd.", "ID")} {a.legalId}
                      {g.role === "Supplier" &&
                        pick(
                          locale,
                          ` · cobró ${crcShort(s.balances[a.address] ?? 0)}`,
                          ` · received ${crcShort(s.balances[a.address] ?? 0)}`,
                        )}
                    </p>
                  </div>
                  {a.active ? (
                    <RevokeActorButton address={a.address} name={a.name} />
                  ) : (
                    <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600">
                      {pick(locale, "Inhabilitado", "Revoked")}
                    </span>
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
      <PageHeader eyebrow={<T es="Órgano fiscalizador" en="Oversight body" />} title={<T es="Registro de actores" en="Actor registry" />}>
        <T
          es="Solo quien está registrado puede crear presupuestos, ejecutarlos o cobrar. Inhabilitar a un proveedor bloquea en el contrato cualquier pago nuevo a esa cuenta."
          en="Only registered actors can create budgets, execute them, or receive payments. Revoking a supplier blocks any new payments to that account at the contract level."
        />
      </PageHeader>
      <FiscalTabs active="actores" />
      <div className="mb-6">
        <Suspense fallback={<Loading />}>
          <AccountsCard />
        </Suspense>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <Suspense fallback={<Loading />}>
            <Actors />
          </Suspense>
        </div>
        <Card className="h-fit lg:col-span-2">
          <h2 className="mb-4 font-semibold text-ink">
            <T es="Registrar actor" en="Register actor" />
          </h2>
          <RegisterActorForm />
        </Card>
      </div>
    </>
  );
}
