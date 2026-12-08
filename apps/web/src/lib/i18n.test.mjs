import assert from "node:assert/strict";
import { test } from "node:test";

import { DEFAULT_LOCALE, LOCALE_COOKIE, normalizeLocale, pick, roleLabel } from "./i18n.ts";

test("locale defaults and cookie name match configuration", () => {
  assert.equal(DEFAULT_LOCALE, "es");
  assert.equal(LOCALE_COOKIE, "arca_locale");
});

test("normalizeLocale maps only 'en' to en and everything else to es", () => {
  assert.equal(normalizeLocale("en"), "en");
  assert.equal(normalizeLocale("es"), "es");
  assert.equal(normalizeLocale(""), "es");
  assert.equal(normalizeLocale(null), "es");
  assert.equal(normalizeLocale(undefined), "es");
  assert.equal(normalizeLocale("fr"), "es");
});

test("pick selects localized values based on active locale", () => {
  assert.equal(pick("es", "Inicio", "Home"), "Inicio");
  assert.equal(pick("en", "Inicio", "Home"), "Home");
});

test("roleLabel formats known, unknown, and empty roles in ES and EN", () => {
  assert.equal(roleLabel("Admin", "es"), "Fiscalizador");
  assert.equal(roleLabel("Admin", "en"), "Oversight");
  assert.equal(roleLabel("Authority", "es"), "Financiador");
  assert.equal(roleLabel("Authority", "en"), "Funder");
  assert.equal(roleLabel("Institution", "es"), "Ejecutor");
  assert.equal(roleLabel("Institution", "en"), "Executor");
  assert.equal(roleLabel("Supplier", "es"), "Proveedor");
  assert.equal(roleLabel("Supplier", "en"), "Supplier");

  assert.equal(roleLabel("Observer", "es"), "Observer");
  assert.equal(roleLabel(null, "es"), "Sin rol");
  assert.equal(roleLabel(undefined, "en"), "No role");
});
