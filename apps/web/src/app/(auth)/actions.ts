"use server";

import { AuthError, CredentialsSignin } from "next-auth";
import { redirect } from "next/navigation";

import { signIn, signOut } from "@/auth";
import { homeFor, normalizeEmail, safeNext, signupProblem } from "@/lib/auth-rules";
import { pick, type Locale } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";
import { AuthUnavailableError, createUser, findUserByEmail } from "@/lib/users";

export type AuthFormState = { ok: boolean; message: string } | null;

const SIGNUP_PROBLEM_EN: Record<string, string> = {
  "Escribí tu nombre completo.": "Enter your full name.",
  "El correo no es válido.": "Please enter a valid email address.",
  "La contraseña necesita al menos 8 caracteres.": "Password must be at least 8 characters.",
  "La contraseña puede tener como máximo 72 caracteres.": "Password can be at most 72 characters.",
  "La contraseña necesita una mayúscula.": "Password must include an uppercase letter.",
  "La contraseña necesita una minúscula.": "Password must include a lowercase letter.",
  "La contraseña necesita un número o un símbolo.": "Password must include a number or symbol.",
  "Las contraseñas no coinciden.": "Passwords do not match.",
};

function loginError(locale: Locale) {
  return pick(locale, "Correo o contraseña incorrectos.", "Incorrect email or password.");
}

function unavailableError(locale: Locale) {
  return pick(
    locale,
    "Las cuentas no están disponibles en este momento. Probá de nuevo más tarde.",
    "Accounts are unavailable right now. Please try again later.",
  );
}

function stateMessage(code: string, locale: Locale): string | undefined {
  if (code === "pending") {
    return pick(
      locale,
      "Tu cuenta todavía espera aprobación del órgano fiscalizador.",
      "Your account is still awaiting approval from the oversight body.",
    );
  }
  if (code === "rejected") {
    return pick(
      locale,
      "Tu cuenta no tiene acceso. Consultá con el órgano fiscalizador.",
      "Your account does not have access. Contact the oversight body.",
    );
  }
  return undefined;
}

export async function loginAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const locale = await getLocale();
  const email = normalizeEmail(String(form.get("email") ?? ""));
  const password = String(form.get("password") ?? "");
  const next = safeNext(String(form.get("next") ?? ""));
  if (!email || !password) {
    return {
      ok: false,
      message: pick(locale, "Escribí tu correo y tu contraseña.", "Enter your email and password."),
    };
  }

  try {
    await signIn("credentials", { email, password, redirect: false });
  } catch (err) {
    if (err instanceof CredentialsSignin) {
      return { ok: false, message: stateMessage(err.code, locale) ?? loginError(locale) };
    }
    if (err instanceof AuthError) {
      console.error(err);
      return { ok: false, message: unavailableError(locale) };
    }
    throw err;
  }

  const user = await findUserByEmail(email);
  redirect(next ?? homeFor(user));
}

export async function signupAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const locale = await getLocale();
  const input = {
    name: String(form.get("name") ?? ""),
    email: String(form.get("email") ?? ""),
    password: String(form.get("password") ?? ""),
    confirm: String(form.get("confirm") ?? ""),
  };
  const problem = signupProblem(input);
  if (problem) {
    return {
      ok: false,
      message: locale === "en" ? (SIGNUP_PROBLEM_EN[problem] ?? problem) : problem,
    };
  }

  try {
    const user = await createUser(input);
    if (!user) {
      return {
        ok: false,
        message: pick(
          locale,
          "Ya existe una cuenta con ese correo. Iniciá sesión.",
          "An account with that email already exists. Sign in instead.",
        ),
      };
    }
  } catch (err) {
    if (err instanceof AuthUnavailableError) return { ok: false, message: unavailableError(locale) };
    throw err;
  }
  return {
    ok: true,
    message: pick(
      locale,
      "Listo, tu cuenta quedó creada. El órgano fiscalizador tiene que asignarte un rol antes de que puedas entrar.",
      "Your account has been created. The oversight body must assign you a role before you can sign in.",
    ),
  };
}

export async function logoutAction(): Promise<void> {
  await signOut({ redirectTo: "/" });
}
