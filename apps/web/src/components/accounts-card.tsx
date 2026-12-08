import { currentUser } from "@/auth";
import { canSignAs } from "@/lib/auth-rules";
import { EXECUTORS, FUNDERS, liveChainState } from "@/lib/chain";
import { pick, roleLabel } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";
import { AuthUnavailableError, listUsers, type AccountUser } from "@/lib/users";

import { AccountAccessForm, type SlugOption } from "./account-forms";
import { Card } from "./ui";

const STATUS: Record<AccountUser["status"], { labelEs: string; labelEn: string; cls: string }> = {
  pending: { labelEs: "Pendiente", labelEn: "Pending", cls: "bg-amber-50 text-amber-800" },
  active: { labelEs: "Activa", labelEn: "Active", cls: "bg-emerald-50 text-emerald-800" },
  rejected: { labelEs: "Rechazada", labelEn: "Rejected", cls: "bg-zinc-100 text-zinc-600" },
};

/** Web accounts: pending ones first, so the fiscalizador can assign their role. Reads the DB: render inside Suspense. */
export async function AccountsCard() {
  const [me, locale] = await Promise.all([currentUser(), getLocale()]);
  if (!canSignAs(me, "fiscalizador")) return null;

  let users: AccountUser[];
  try {
    users = await listUsers();
  } catch (err) {
    if (!(err instanceof AuthUnavailableError)) throw err;
    return (
      <Card>
        <h2 className="font-semibold text-ink">{pick(locale, "Cuentas de la web", "Web accounts")}</h2>
        <p className="mt-2 text-sm text-muted">{err.message}</p>
      </Card>
    );
  }

  const state = await liveChainState().catch(() => null);
  const nameOf = (address: string, slug: string) => state?.actors[address]?.name ?? slug;
  const funders: SlugOption[] = Object.entries(FUNDERS).map(([slug, f]) => ({ slug, name: nameOf(f.address, slug) }));
  const executors: SlugOption[] = Object.entries(EXECUTORS).map(([slug, e]) => ({ slug, name: nameOf(e.address, slug) }));
  const slugName = (slug: string | null) => [...funders, ...executors].find((o) => o.slug === slug)?.name ?? slug;
  const pending = users.filter((u) => u.status === "pending").length;

  return (
    <Card>
      <h2 className="font-semibold text-ink">
        {pick(locale, "Cuentas de la web", "Web accounts")} ({users.length})
        {pending > 0 && (
          <span className="ml-2 text-sm font-medium text-amber-700">
            · {pending} {pick(locale, "por revisar", "to review")}
          </span>
        )}
      </h2>
      <p className="mt-1 text-xs text-muted">
        {pick(
          locale,
          "Quien se registra entra sin rol. Asignale uno para que pueda usar su panel.",
          "New sign-ups start without a role. Assign one so they can access their dashboard.",
        )}
      </p>
      <ul className="mt-3 divide-y divide-line">
        {users.map((u) => (
          <li key={u.id} className="flex flex-col gap-2.5 py-3 text-sm lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-ink">
                {u.name}{" "}
                <span className={`ml-1 rounded-full px-2 py-0.5 text-xs font-medium ${STATUS[u.status].cls}`}>
                  {pick(locale, STATUS[u.status].labelEs, STATUS[u.status].labelEn)}
                </span>
              </p>
              <p className="truncate text-xs text-muted">
                {u.email}
                {u.role && ` · ${roleLabel(u.role, locale)}${u.slug ? ` (${slugName(u.slug)})` : ""}`}
              </p>
            </div>
            {u.id !== me?.id && (
              <div className="shrink-0">
                <AccountAccessForm
                  userId={u.id}
                  initialRole={u.role}
                  initialSlug={u.slug}
                  funders={funders}
                  executors={executors}
                  canReject={u.status !== "rejected"}
                />
              </div>
            )}
          </li>
        ))}
        {users.length === 0 && (
          <li className="py-3 text-sm text-muted">{pick(locale, "Todavía no hay cuentas.", "No accounts yet.")}</li>
        )}
      </ul>
    </Card>
  );
}
