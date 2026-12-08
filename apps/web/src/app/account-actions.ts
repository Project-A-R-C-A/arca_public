"use server";

import { refresh } from "next/cache";

import { verifiedCurrentUser } from "@/auth";
import type { ActionState } from "@/app/actions";
import { canSignAs, isUserRole, roleNeedsSlug } from "@/lib/auth-rules";
import { isExecutor, isFunder } from "@/lib/chain";
import { AuthUnavailableError, grantAccess, rejectUser } from "@/lib/users";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function requireFiscalizador(): Promise<
  { ok: true; user: { id: string } } | { ok: false; denied: ActionState }
> {
  const user = await verifiedCurrentUser();
  if (canSignAs(user, "fiscalizador") && user) return { ok: true, user };
  return {
    ok: false,
    denied: {
      ok: false,
      message: user ? "Tu cuenta no tiene permiso para esta acción." : "Iniciá sesión para hacer esto.",
    },
  };
}

/** The fiscalizador activates a pending account with a role (and which institution or funder). */
export async function grantAccountAccess(_prev: ActionState, form: FormData): Promise<ActionState> {
  const auth = await requireFiscalizador();
  if (!auth.ok) return auth.denied;

  const id = String(form.get("userId") ?? "");
  const role = String(form.get("role") ?? "");
  const rawSlug = String(form.get("slug") ?? "");
  if (!UUID.test(id)) return { ok: false, message: "Cuenta desconocida." };
  if (!isUserRole(role)) return { ok: false, message: "Elegí un rol." };
  if (auth.user.id === id && role !== "Admin") {
    return { ok: false, message: "No podés quitarte tu propio rol de fiscalizador." };
  }

  let slug: string | null = null;
  if (roleNeedsSlug(role)) {
    const valid = role === "Authority" ? isFunder(rawSlug) : isExecutor(rawSlug);
    if (!valid) return { ok: false, message: role === "Authority" ? "Elegí el financiador." : "Elegí la institución." };
    slug = rawSlug;
  }

  try {
    if (!(await grantAccess(id, role, slug))) return { ok: false, message: "La cuenta ya no existe." };
  } catch (err) {
    if (err instanceof AuthUnavailableError) return { ok: false, message: err.message };
    throw err;
  }
  refresh();
  return { ok: true, message: "Cuenta habilitada. La persona ya puede iniciar sesión." };
}

export async function rejectAccount(_prev: ActionState, form: FormData): Promise<ActionState> {
  const auth = await requireFiscalizador();
  if (!auth.ok) return auth.denied;

  const id = String(form.get("userId") ?? "");
  if (!UUID.test(id)) return { ok: false, message: "Cuenta desconocida." };
  if (auth.user.id === id) return { ok: false, message: "No podés quitarte el acceso a vos mismo." };

  try {
    if (!(await rejectUser(id))) return { ok: false, message: "La cuenta ya no existe." };
  } catch (err) {
    if (err instanceof AuthUnavailableError) return { ok: false, message: err.message };
    throw err;
  }
  refresh();
  return { ok: true, message: "Cuenta rechazada: ya no puede entrar." };
}
