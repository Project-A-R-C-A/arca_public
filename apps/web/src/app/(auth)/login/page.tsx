import type { Metadata } from "next";
import { Suspense } from "react";

import { LoginForm } from "../auth-forms";
import { RedirectIfSignedIn } from "../redirect-if-signed-in";

export const metadata: Metadata = { title: "Iniciar sesión · Arca" };

export default function LoginPage() {
  return (
    <>
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </>
  );
}
