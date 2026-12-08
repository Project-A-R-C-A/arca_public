import { redirect } from "next/navigation";

import { currentUser } from "@/auth";
import { homeFor } from "@/lib/auth-rules";

/** Someone already signed in goes to their page instead of the login form. Reads the session: render inside Suspense. */
export async function RedirectIfSignedIn() {
  const user = await currentUser();
  if (user) redirect(homeFor(user));
  return null;
}
