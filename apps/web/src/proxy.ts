// Optimistic route check (pattern from Sego's proxy.ts): reads the Auth.js session
// cookie and sends people to /login or to their own page. The real check is
// inside each server action (see requireSigner in app/actions.ts).
import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { accessFor, homeFor } from "@/lib/auth-rules";

export default auth((req) => {
  const { pathname, search } = req.nextUrl;
  const user = req.auth?.user ?? null;
  const access = accessFor(pathname, user && { role: user.role, slug: user.slug });
  if (access === "ok") return NextResponse.next();
  if (access === "login") {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  return NextResponse.redirect(new URL(homeFor(user && { role: user.role, slug: user.slug }), req.url));
});

export const config = {
  matcher: ["/fiscalizador/:path*", "/financiador/:path*", "/ejecutor/:path*", "/proveedor/:path*"],
};
