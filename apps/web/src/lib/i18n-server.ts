import { cookies } from "next/headers";

import { LOCALE_COOKIE, normalizeLocale, type Locale } from "./i18n";

/**
 * Reads the active locale from the `arca_locale` cookie on the server.
 * Must be called inside a dynamic Server Component (wrapped in Suspense under cacheComponents).
 */
export async function getLocale(): Promise<Locale> {
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}
