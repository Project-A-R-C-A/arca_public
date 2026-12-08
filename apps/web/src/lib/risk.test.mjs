import assert from "node:assert/strict";
import { test } from "node:test";

import { HIGH, MEDIUM, baseRules, scoreExpense } from "./risk.ts";

const DAY = 86_400_000;
const BASE_TS = Date.UTC(2026, 11, 5, 12, 0, 0);

function makeExpense(overrides = {}) {
  return {
    id: 1,
    budgetId: 1,
    lineCode: "5.02.02 Vías de comunicación",
    supplier: "GSUPPLIER_A",
    amount: 4_000_000,
    invoiceHash: "0".repeat(64),
    description: "Bacheo de vía cantonal tramo norte",
    status: "Requested",
    riskScore: 0,
    note: "",
    retained: 0,
    deliveryHash: null,
    requestedAt: BASE_TS,
    updatedAt: BASE_TS,
    ...overrides,
  };
}

test("baseRules returns low baseline score when no anomaly signals trigger", () => {
  const res = baseRules({
    expense: makeExpense({ amount: 5_000_000 }),
    supplierName: "Constructora Orosí S.A.",
    context: [makeExpense({ id: 2, supplier: "GSUPPLIER_A", amount: 4_000_000, description: "Alcantarillado sector sur" })],
  });
  assert.equal(res.score, 5);
  assert.equal(res.level, "bajo");
  assert.equal(res.signals.length, 0);
  assert.equal(res.source, "reglas-base");
  assert.match(res.explanation, /dentro de los rangos/);
});

test("baseRules detects sobreprecio above 1.4x line reference", () => {
  const res = baseRules({
    expense: makeExpense({ lineCode: "1.08.05 Mantenimiento", amount: 15_000_000 }),
    supplierName: "Constructora Orosí S.A.",
    context: [],
  });
  assert.ok(res.signals.some((s) => s.type === "sobreprecio"));
  assert.ok(res.score >= MEDIUM);
});

test("baseRules detects fraccionamiento within 60 days while ignoring Rejected context", () => {
  const rejected = makeExpense({ id: 2, supplier: "GSUPPLIER_A", amount: 20_000_000, status: "Rejected" });
  const cleanRes = baseRules({
    expense: makeExpense({ id: 3, supplier: "GSUPPLIER_A", amount: 6_000_000 }),
    supplierName: "Constructora Orosí S.A.",
    context: [rejected],
  });
  assert.equal(cleanRes.signals.some((s) => s.type === "fraccionamiento"), false);

  const prior = makeExpense({
    id: 4,
    supplier: "GSUPPLIER_A",
    amount: 10_000_000,
    status: "Executed",
    description: "Limpieza de cunetas sector oeste",
    requestedAt: BASE_TS - 10 * DAY,
  });
  const splitRes = baseRules({
    expense: makeExpense({ id: 5, supplier: "GSUPPLIER_A", amount: 6_000_000 }),
    supplierName: "Constructora Orosí S.A.",
    context: [prior],
  });
  assert.ok(splitRes.signals.some((s) => s.type === "fraccionamiento"));
});

test("baseRules detects concentracion_proveedor, objeto_similar, proveedor_nuevo, and high-risk cap", () => {
  const context = [
    makeExpense({ id: 10, supplier: "GSUPPLIER_OTHER_1", amount: 2_000_000, description: "Pintura de escuela" }),
    makeExpense({ id: 11, supplier: "GSUPPLIER_OTHER_2", amount: 2_000_000, description: "Compra de luminarias" }),
    makeExpense({ id: 12, supplier: "GSUPPLIER_A", amount: 12_000_000, description: "Bacheo calle La Esperanza norte", requestedAt: BASE_TS - 5 * DAY }),
  ];

  const highRes = baseRules({
    expense: makeExpense({
      id: 13,
      supplier: "GSUPPLIER_A",
      lineCode: "1.08.05 Mantenimiento",
      amount: 30_000_000,
      description: "Bacheo calle La Esperanza norte",
    }),
    supplierName: "Constructora Orosí S.A.",
    context,
  });

  const types = new Set(highRes.signals.map((s) => s.type));
  assert.ok(types.has("sobreprecio"));
  assert.ok(types.has("concentracion_proveedor"));
  assert.ok(types.has("objeto_similar"));
  assert.ok(highRes.score >= HIGH && highRes.score <= 100);
  assert.equal(highRes.level, "alto");

  const newSupRes = baseRules({
    expense: makeExpense({ id: 14, supplier: "GSUPPLIER_BRAND_NEW", amount: 1_000_000 }),
    supplierName: "Proveedor Nuevo S.A.",
    context,
  });
  assert.ok(newSupRes.signals.some((s) => s.type === "proveedor_nuevo"));
});

test("scoreExpense falls back to baseRules when RISK_ENGINE_URL is unset or unreachable", async () => {
  const prev = process.env.RISK_ENGINE_URL;
  delete process.env.RISK_ENGINE_URL;
  try {
    const input = {
      expense: makeExpense({ amount: 3_000_000 }),
      supplierName: "Constructora Orosí S.A.",
      context: [],
    };
    const r1 = await scoreExpense(input);
    assert.equal(r1.source, "reglas-base");
    assert.equal(r1.score, 5);

    process.env.RISK_ENGINE_URL = "http://127.0.0.1:1";
    const r2 = await scoreExpense(input);
    assert.equal(r2.source, "reglas-base");
    assert.equal(r2.score, 5);
  } finally {
    if (prev === undefined) delete process.env.RISK_ENGINE_URL;
    else process.env.RISK_ENGINE_URL = prev;
  }
});
