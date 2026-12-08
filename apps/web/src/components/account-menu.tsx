import Link from "next/link";

import { logoutAction } from "@/app/(auth)/actions";
import { currentUser } from "@/auth";
import { homeFor } from "@/lib/auth-rules";
import { pick, roleLabel } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";

/** Who is signed in, with a link to their page and a sign-out button. Reads the session: render inside Suspense. */
export async function AccountMenu() {
  const [user, locale] = await Promise.all([currentUser(), getLocale()]);
  if (!user) {
    return (
      <Link href="/login" className="btn btn-sm">
        {pick(locale, "Iniciar sesión", "Sign in")}
      </Link>
    );
  }
  const initials = user.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return (
    <div className="flex items-center gap-2">
      <Link
        href={homeFor(user)}
        className="flex min-w-0 items-center gap-2 rounded-[10px] px-1.5 py-1 hover:bg-mist"
        title={pick(locale, "Ir a mi panel", "Go to my dashboard")}
      >
        <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-sky/60 text-[11px] font-extrabold text-accent">{initials || "?"}</span>
        <span className="hidden min-w-0 text-left sm:block">
          <b className="block max-w-[160px] truncate text-[13px] leading-tight">{user.name}</b>
          <small className="block text-[11.5px] leading-tight text-slate-blue">{roleLabel(user.role, locale)}</small>
        </span>
      </Link>
      <form action={logoutAction}>
        <button type="submit" className="btn btn-sec btn-sm">
          {pick(locale, "Salir", "Sign out")}
        </button>
      </form>
    </div>
  );
}
