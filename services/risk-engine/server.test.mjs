import assert from "node:assert/strict";
import { after, before, test } from "node:test";

import { HIGH, MEDIUM, scoreRequest, validateScoreRequest } from "./scorer.mjs";
import { createServer } from "./server.mjs";

let server;
let baseUrl;

before(async () => {
  server = createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
  await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
});

test("validateScoreRequest accepts valid payloads and rejects malformed inputs", () => {
  const ok = {
    supplier: "GAJM...EYLD",
    supplier_name: "Constructora Orosí S.A.",
    line_code: "5.02.02 Vías de comunicación",
    amount: 4_500_000,
    description: "Bacheo calle La Esperanza",
    requested_at: "2026-12-07T15:00:00.000Z",
    context: [],
  };
  assert.equal(validateScoreRequest(ok), null);
  assert.match(validateScoreRequest(null), /JSON object/);
  assert.match(validateScoreRequest({ ...ok, supplier: "" }), /supplier/);
  assert.match(validateScoreRequest({ ...ok, line_code: "" }), /line_code/);
  assert.match(validateScoreRequest({ ...ok, amount: -5 }), /amount/);
  assert.match(validateScoreRequest({ ...ok, description: 123 }), /description/);
  assert.match(validateScoreRequest({ ...ok, requested_at: "not-a-date" }), /requested_at/);
  assert.match(validateScoreRequest({ ...ok, context: "bad" }), /context/);
});

test("scoreRequest produces low, medium, and high risk levels with signals", () => {
  const low = scoreRequest({
    supplier: "GSUP_A",
    supplier_name: "Constructora Orosí S.A.",
    line_code: "5.02.02 Vías de comunicación",
    amount: 4_000_000,
    description: "Limpieza de drenaje",
    requested_at: "2026-12-07T15:00:00.000Z",
    context: [
      {
        supplier: "GSUP_A",
        line_code: "5.02.02 Vías de comunicación",
        amount: 3_000_000,
        description: "Pintura de puente",
        status: "Executed",
        requested_at: "2026-12-01T15:00:00.000Z",
      },
      {
        supplier: "GSUP_B",
        line_code: "1.08.05 Mantenimiento",
        amount: 20_000_000,
        description: "Descartado",
        status: "Rejected",
        requested_at: "2026-12-02T15:00:00.000Z",
      },
    ],
  });
  assert.equal(low.level, "bajo");
  assert.ok(low.score < MEDIUM);

  const high = scoreRequest({
    supplier: "GSUP_A",
    supplier_name: "Constructora Orosí S.A.",
    line_code: "1.08.05 Mantenimiento de vías",
    amount: 18_000_000,
    description: "Bacheo calle La Esperanza",
    requested_at: "2026-12-07T15:00:00.000Z",
    context: [
      {
        supplier: "GSUP_A",
        line_code: "1.08.05 Mantenimiento de vías",
        amount: 4_500_000,
        description: "Bacheo calle La Esperanza",
        status: "Executed",
        requested_at: "2026-12-04T22:22:00.000Z",
      },
      {
        supplier: "GSUP_C",
        line_code: "5.01.99 Obras",
        amount: 2_000_000,
        description: "Luminarias",
        status: "Executed",
        requested_at: "2026-12-03T10:00:00.000Z",
      },
    ],
  });
  assert.equal(high.level, "alto");
  assert.ok(high.score >= HIGH && high.score <= 100);
  const types = new Set(high.signals.map((s) => s.type));
  assert.ok(types.has("sobreprecio"));
  assert.ok(types.has("fraccionamiento"));
  assert.ok(types.has("concentracion_proveedor"));
  assert.ok(types.has("objeto_similar"));
});

test("HTTP server handles GET /health, POST /score, and error status codes", async () => {
  const healthRes = await fetch(`${baseUrl}/health`);
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.ok, true);
  assert.equal(health.service, "arca-risk-engine");

  const scoreRes = await fetch(`${baseUrl}/score`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      supplier: "GAJM_TEST",
      supplier_name: "Proveedora Demo",
      line_code: "1.08.05 Mantenimiento",
      amount: 12_000_000,
      description: "Bacheo sector sur",
      requested_at: "2026-12-07T15:00:00.000Z",
      context: [],
    }),
  });
  assert.equal(scoreRes.status, 200);
  const scored = await scoreRes.json();
  assert.equal(typeof scored.score, "number");
  assert.ok(["bajo", "medio", "alto"].includes(scored.level));
  assert.ok(Array.isArray(scored.signals));
  assert.equal(typeof scored.explanation, "string");
  assert.equal(typeof scored.recommended_action, "string");

  const badJsonRes = await fetch(`${baseUrl}/score`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{not-json",
  });
  assert.equal(badJsonRes.status, 400);

  const missingFieldRes = await fetch(`${baseUrl}/score`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ supplier: "GAJM_TEST" }),
  });
  assert.equal(missingFieldRes.status, 400);

  const methodRes = await fetch(`${baseUrl}/score`);
  assert.equal(methodRes.status, 405);

  const notFoundRes = await fetch(`${baseUrl}/unknown`);
  assert.equal(notFoundRes.status, 404);
});
