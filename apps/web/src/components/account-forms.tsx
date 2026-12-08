"use client";

import { useActionState, useState } from "react";

import { grantAccountAccess, rejectAccount } from "@/app/account-actions";
import { pick } from "@/lib/i18n";

import { Result } from "./action-forms";
import { useLocale } from "./i18n-provider";

export type SlugOption = { slug: string; name: string };

const ROLE_OPTIONS = [
  { value: "Institution", labelEs: "Ejecutor (institución)", labelEn: "Executor (institution)" },
  { value: "Authority", labelEs: "Financiador", labelEn: "Funder" },
  { value: "Supplier", labelEs: "Proveedor", labelEn: "Supplier" },
  { value: "Admin", labelEs: "Fiscalizador", labelEn: "Oversight" },
];

/** Role picker plus approve/reject buttons for one account. */
export function AccountAccessForm({
  userId,
  initialRole,
  initialSlug,
  funders,
  executors,
  canReject,
}: {
  userId: string;
  initialRole?: string | null;
  initialSlug?: string | null;
  funders: SlugOption[];
  executors: SlugOption[];
  canReject: boolean;
}) {
  const { locale } = useLocale();
  const [role, setRole] = useState(initialRole ?? "Institution");
  const [granted, grant, granting] = useActionState(grantAccountAccess, null);
  const [rejected, reject, rejecting] = useActionState(rejectAccount, null);
  const slugs = role === "Authority" ? funders : role === "Institution" ? executors : null;
  const defaultSlug = slugs?.some((o) => o.slug === initialSlug) ? (initialSlug ?? undefined) : undefined;

  return (
    <div className="w-full sm:w-auto">
      <div className="flex flex-wrap items-center gap-2">
        <form action={grant} className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="userId" value={userId} />
          <select
            name="role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="campo !h-9 !w-auto !rounded-[11px] !px-3 !text-[13.5px]"
            aria-label={pick(locale, "Rol", "Role")}
          >
            {ROLE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {pick(locale, o.labelEs, o.labelEn)}
              </option>
            ))}
          </select>
          {slugs && (
            <select
              key={role}
              name="slug"
              defaultValue={defaultSlug}
              className="campo !h-9 !w-auto !rounded-[11px] !px-3 !text-[13.5px]"
              aria-label={pick(locale, "Cuál", "Entity")}
            >
              {slugs.map((o) => (
                <option key={o.slug} value={o.slug}>
                  {o.name}
                </option>
              ))}
            </select>
          )}
          <button disabled={granting} className="btn btn-sm">
            {granting ? pick(locale, "Guardando…", "Saving…") : pick(locale, "Habilitar", "Enable")}
          </button>
        </form>
        {canReject && (
          <form action={reject}>
            <input type="hidden" name="userId" value={userId} />
            <button disabled={rejecting} className="btn btn-rojo btn-sm">
              {rejecting ? pick(locale, "Guardando…", "Saving…") : pick(locale, "Rechazar", "Reject")}
            </button>
          </form>
        )}
      </div>
      <Result state={granted ?? rejected} />
    </div>
  );
}
