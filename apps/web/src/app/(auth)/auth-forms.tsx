"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useState } from "react";

import { useLocale } from "@/components/i18n-provider";
import { pick } from "@/lib/i18n";

import { loginAction, signupAction, type AuthFormState } from "./actions";

function Field({
  label,
  name,
  type = "text",
  autoComplete,
  placeholder,
}: {
  label: string;
  name: string;
  type?: string;
  autoComplete: string;
  placeholder?: string;
}) {
  const { locale } = useLocale();
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";
  return (
    <label className="block text-left">
      <span className="lab">{label}</span>
      <span className="relative block">
        <input
          className={`campo ${isPassword ? "pr-20" : ""}`}
          name={name}
          type={isPassword && visible ? "text" : type}
          autoComplete={autoComplete}
          placeholder={placeholder}
          required
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            className="absolute inset-y-0 right-3 my-auto h-8 rounded-lg px-2 text-xs font-bold text-muted hover:text-ink"
          >
            {visible ? pick(locale, "Ocultar", "Hide") : pick(locale, "Mostrar", "Show")}
          </button>
        )}
      </span>
    </label>
  );
}

function Message({ state }: { state: AuthFormState }) {
  if (!state) return null;
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={`aviso rounded-xl px-3.5 py-2.5 text-left text-[13px] font-semibold ${
        state.ok ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"
      }`}
    >
      {state.message}
    </p>
  );
}

function Submit({ pending, idle, busy }: { pending: boolean; idle: string; busy: string }) {
  return (
    <button type="submit" disabled={pending} className="btn mt-2 h-12 w-full text-[15px]">
      {pending && <span className="gira" aria-hidden />}
      {pending ? busy : idle}
    </button>
  );
}

export function LoginForm() {
  const { locale } = useLocale();
  const next = useSearchParams().get("next") ?? "";
  const [state, run, pending] = useActionState(loginAction, null);
  return (
    <>
      <header>
        <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.04em] sm:text-[32px]">
          {pick(locale, "Bienvenido de nuevo", "Welcome back")}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {pick(locale, "Entrá para revisar, solicitar o recibir pagos.", "Sign in to review, request, or receive payments.")}
        </p>
      </header>
      <form action={run} className="mt-7 space-y-4">
        <input type="hidden" name="next" value={next} />
        <Field
          label={pick(locale, "Correo electrónico", "Email")}
          name="email"
          type="email"
          autoComplete="email"
          placeholder={pick(locale, "nombre@ejemplo.com", "name@example.com")}
        />
        <Field
          label={pick(locale, "Contraseña", "Password")}
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
        />
        <Message state={state} />
        <Submit
          pending={pending}
          idle={pick(locale, "Iniciar sesión", "Sign in")}
          busy={pick(locale, "Entrando…", "Signing in…")}
        />
      </form>
      <p className="mt-6 text-sm text-muted">
        {pick(locale, "¿No tenés cuenta?", "Don't have an account?")}{" "}
        <Link href="/signup" className="font-bold text-accent underline-offset-4 hover:underline">
          {pick(locale, "Registrate", "Sign up")}
        </Link>
      </p>
    </>
  );
}

export function SignupForm() {
  const { locale } = useLocale();
  const [state, run, pending] = useActionState(signupAction, null);
  return (
    <>
      <header>
        <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.04em] sm:text-[32px]">
          {pick(locale, "Creá tu cuenta", "Create your account")}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {pick(
            locale,
            "El órgano fiscalizador revisa cada cuenta nueva y le asigna su rol.",
            "The oversight body reviews every new account and assigns its role.",
          )}
        </p>
      </header>
      {state?.ok ? (
        <div className="mt-7 space-y-4">
          <Message state={state} />
          <Link href="/login" className="btn h-12 w-full text-[15px]">
            {pick(locale, "Ir a iniciar sesión", "Go to sign in")}
          </Link>
        </div>
      ) : (
        <form action={run} className="mt-7 space-y-4">
          <Field
            label={pick(locale, "Nombre completo", "Full name")}
            name="name"
            autoComplete="name"
            placeholder="Ana Mora Solís"
          />
          <Field
            label={pick(locale, "Correo electrónico", "Email")}
            name="email"
            type="email"
            autoComplete="email"
            placeholder={pick(locale, "nombre@ejemplo.com", "name@example.com")}
          />
          <Field
            label={pick(locale, "Contraseña", "Password")}
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder={pick(locale, "Mínimo 8 caracteres", "At least 8 characters")}
          />
          <Field
            label={pick(locale, "Confirmá la contraseña", "Confirm password")}
            name="confirm"
            type="password"
            autoComplete="new-password"
            placeholder="••••••••"
          />
          <p className="text-left text-xs text-muted">
            {pick(
              locale,
              "Usá al menos 8 caracteres, con una mayúscula, una minúscula y un número o símbolo.",
              "Use at least 8 characters, with an uppercase letter, a lowercase letter, and a number or symbol.",
            )}
          </p>
          <Message state={state} />
          <Submit
            pending={pending}
            idle={pick(locale, "Crear cuenta", "Create account")}
            busy={pick(locale, "Creando la cuenta…", "Creating account…")}
          />
        </form>
      )}
      <p className="mt-6 text-sm text-muted">
        {pick(locale, "¿Ya tenés cuenta?", "Already have an account?")}{" "}
        <Link href="/login" className="font-bold text-accent underline-offset-4 hover:underline">
          {pick(locale, "Iniciá sesión", "Sign in")}
        </Link>
      </p>
    </>
  );
}
