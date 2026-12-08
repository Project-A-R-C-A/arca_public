// Pure auth rules. Run with: pnpm test (Node strips the TS types natively).
import assert from "node:assert/strict";
import { test } from "node:test";

import { accessFor, canSignAs, homeFor, normalizeEmail, passwordProblem, safeNext, signupProblem } from "./auth-rules.ts";

const admin = { role: "Admin", slug: null };
const muni = { role: "Institution", slug: "muni" };
const autoridad = { role: "Authority", slug: "autoridad" };
const supplier = { role: "Supplier", slug: null };

test("password policy matches Sego's (8+ chars, upper, lower, digit or symbol)", () => {
  assert.equal(passwordProblem("Abcdefg1"), null);
  assert.equal(passwordProblem("Abcdefg!"), null);
  assert.match(passwordProblem("Abc1"), /8 caracteres/);
  assert.match(passwordProblem("abcdefg1"), /mayúscula/);
  assert.match(passwordProblem("ABCDEFG1"), /minúscula/);
  assert.match(passwordProblem("Abcdefgh"), /número o un símbolo/);
  assert.match(passwordProblem("A".repeat(70) + "a1" + "x".repeat(10)), /72/);
});

test("emails are trimmed and lowercased", () => {
  assert.equal(normalizeEmail("  Ana@Ejemplo.CR "), "ana@ejemplo.cr");
});

test("signup validation: name, email, password and confirmation", () => {
  const ok = { name: "Ana Mora", email: "ana@ejemplo.cr", password: "Abcdefg1", confirm: "Abcdefg1" };
  assert.equal(signupProblem(ok), null);
  assert.match(signupProblem({ ...ok, name: " " }), /nombre/);
  assert.match(signupProblem({ ...ok, email: "ana" }), /correo/);
  assert.match(signupProblem({ ...ok, confirm: "Abcdefg2" }), /no coinciden/);
  assert.match(signupProblem({ ...ok, password: "abc" }), /8 caracteres/);
});

test("public pages are open to everyone, signed in or not", () => {
  for (const path of ["/", "/demo", "/panel", "/explorar", "/explorar/3", "/verificar", "/reportes", "/vision", "/login", "/signup"]) {
    assert.equal(accessFor(path, null), "ok", path);
    assert.equal(accessFor(path, muni), "ok", path);
  }
});

test("role pages need a session", () => {
  for (const path of ["/fiscalizador", "/fiscalizador/actores", "/financiador/autoridad", "/ejecutor/muni", "/proveedor"]) {
    assert.equal(accessFor(path, null), "login", path);
  }
});

test("each role only enters its own page", () => {
  assert.equal(accessFor("/fiscalizador/presupuestos", admin), "ok");
  assert.equal(accessFor("/ejecutor/muni", admin), "forbidden");
  assert.equal(accessFor("/ejecutor/muni", muni), "ok");
  assert.equal(accessFor("/ejecutor/ong", muni), "forbidden");
  assert.equal(accessFor("/fiscalizador", muni), "forbidden");
  assert.equal(accessFor("/financiador/autoridad", autoridad), "ok");
  assert.equal(accessFor("/financiador/cooperacion", autoridad), "forbidden");
  assert.equal(accessFor("/proveedor", supplier), "ok");
  assert.equal(accessFor("/proveedor", muni), "forbidden");
});

test("prefix tricks do not match another role's page", () => {
  assert.equal(accessFor("/ejecutor/munix", muni), "forbidden");
  assert.equal(accessFor("/fiscalizadorx", null), "ok");
});

test("a user without a role (pending) cannot enter role pages", () => {
  assert.equal(accessFor("/proveedor", { role: null, slug: null }), "forbidden");
});

test("home page per role", () => {
  assert.equal(homeFor(admin), "/fiscalizador");
  assert.equal(homeFor(muni), "/ejecutor/muni");
  assert.equal(homeFor(autoridad), "/financiador/autoridad");
  assert.equal(homeFor(supplier), "/proveedor");
  assert.equal(homeFor(null), "/panel");
});

test("signing rights: admin signs as fiscalizador, others only with their own slug", () => {
  assert.equal(canSignAs(admin, "fiscalizador"), true);
  assert.equal(canSignAs(muni, "fiscalizador"), false);
  assert.equal(canSignAs(muni, "executor", "muni"), true);
  assert.equal(canSignAs(muni, "executor", "ong"), false);
  assert.equal(canSignAs(admin, "executor", "muni"), false);
  assert.equal(canSignAs(autoridad, "funder", "autoridad"), true);
  assert.equal(canSignAs(autoridad, "funder", "cooperacion"), false);
  assert.equal(canSignAs(null, "funder", "autoridad"), false);
});

test("safeNext only accepts same-site paths (no open redirect)", () => {
  assert.equal(safeNext("/ejecutor/muni"), "/ejecutor/muni");
  assert.equal(safeNext("/explorar?x=1"), "/explorar?x=1");
  assert.equal(safeNext("https://evil.example"), null);
  assert.equal(safeNext("//evil.example"), null);
  assert.equal(safeNext("/\\evil.example"), null);
  assert.equal(safeNext("/\t/evil.example"), null);
  assert.equal(safeNext("/\n/evil.example"), null);
  assert.equal(safeNext("/\r/evil.example"), null);
  assert.equal(safeNext("/login"), null);
  assert.equal(safeNext("/login?foo=1"), null);
  assert.equal(safeNext("/signup?next=/panel"), null);
  assert.equal(safeNext(null), null);
});
