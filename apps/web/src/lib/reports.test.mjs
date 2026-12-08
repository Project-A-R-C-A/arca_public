import assert from "node:assert/strict";
import { test } from "node:test";

import { buildReport, paymentsCsv, selectExpenses } from "./reports.ts";

const UNIT = 1e7;

const SUP_A = "GAJMFQHD6AHE5NO5RRGD2LNRMIESXDPJP7INGRJCJSPP4VJZR43WEYLD";
const SUP_B = "GCQORB22WTDYJFH7CIIQD2DX4INIHG4CO3CHHTS2ZYVFSDS6L5K5OUOC";
const MUNI = "GDA257SFNJ4M6ROEBLDYAFE42EH5UDW3V3SXR4HL5AEMVGJF65TH4NKA";
const AUTH = "GCQWEOFQATFWAWCVWJ7IQOLSSYAXBSYEMPFT6ICALJSKIJLLYUCASG26";

function makeChainState() {
  return {
    contractId: "CBG2TVSVPHTXSNJBLNPVZFEBBDHBDXKLKTGJMVHQKIT5ZXWCSJZ2VDGR",
    actors: {
      [MUNI]: { address: MUNI, role: "Institution", name: "Municipalidad de Santa Aurora", legalId: "3-014-042001", active: true },
      [SUP_A]: { address: SUP_A, role: "Supplier", name: "Constructora Orosí, S.A.", legalId: "3-101-554433", active: true },
      [SUP_B]: { address: SUP_B, role: "Supplier", name: "Asfaltos \"Valle\" Ltda.", legalId: "3-102-887766", active: true },
    },
    budgets: [
      {
        id: 1,
        name: "Infraestructura vial 2026",
        institution: MUNI,
        createdBy: AUTH,
        fiscalYear: 2026,
        total: 100_000_000,
        expiresAt: 1_800_000_000,
        status: "Approved",
        lines: [],
      },
      {
        id: 2,
        name: "Parque comunitario",
        institution: MUNI,
        createdBy: AUTH,
        fiscalYear: 2026,
        total: 20_000_000,
        expiresAt: 1_800_000_000,
        status: "Approved",
        lines: [],
      },
    ],
    expenses: [
      {
        id: 1,
        budgetId: 1,
        lineCode: "5.02.02 Vías de comunicación",
        supplier: SUP_A,
        amount: 2_000_000,
        invoiceHash: "a".repeat(64),
        description: "Bacheo, tramo \"norte\"",
        status: "Executed",
        riskScore: 10,
        note: "",
        retained: 200_000,
        deliveryHash: null,
        requestedAt: 1000,
        updatedAt: 2000,
      },
      {
        id: 2,
        budgetId: 1,
        lineCode: "5.02.02 Vías de comunicación",
        supplier: SUP_B,
        amount: 1_000_000,
        invoiceHash: "b".repeat(64),
        description: "Demarcación vial",
        status: "Delivered",
        riskScore: 5,
        note: "",
        retained: 100_000,
        deliveryHash: "c".repeat(64),
        requestedAt: 1000,
        updatedAt: 3000,
      },
      {
        id: 3,
        budgetId: 2,
        lineCode: "1.08.05 Mantenimiento",
        supplier: SUP_A,
        amount: 500_000,
        invoiceHash: "d".repeat(64),
        description: "Jardinería",
        status: "Withheld",
        riskScore: 15,
        note: "Entrega incompleta",
        retained: 50_000,
        deliveryHash: null,
        requestedAt: 1000,
        updatedAt: 4000,
      },
      {
        id: 4,
        budgetId: 1,
        lineCode: "5.02.02 Vías de comunicación",
        supplier: SUP_A,
        amount: 900_000,
        invoiceHash: "e".repeat(64),
        description: "Pendiente",
        status: "Requested",
        riskScore: 5,
        note: "",
        retained: 0,
        deliveryHash: null,
        requestedAt: 1000,
        updatedAt: 1000,
      },
      {
        id: 5,
        budgetId: 1,
        lineCode: "5.02.02 Vías de comunicación",
        supplier: SUP_B,
        amount: 700_000,
        invoiceHash: "f".repeat(64),
        description: "Rechazado",
        status: "Rejected",
        riskScore: 80,
        note: "Sin respaldo",
        retained: 0,
        deliveryHash: null,
        requestedAt: 1000,
        updatedAt: 1000,
      },
    ],
    events: [
      {
        id: "ev-1",
        kind: "expense_executed",
        ledger: 10,
        closedAt: "2026-12-05T10:00:00Z",
        txHash: "tx1",
        ref: "1",
        data: { amount: 1_800_000 * UNIT },
      },
      {
        id: "ev-2",
        kind: "expense_executed",
        ledger: 11,
        closedAt: "2026-12-06T10:00:00Z",
        txHash: "tx2",
        ref: "2",
        data: { amount: 900_000 * UNIT },
      },
      {
        id: "ev-3",
        kind: "delivery_confirmed",
        ledger: 12,
        closedAt: "2026-12-06T12:00:00Z",
        txHash: "tx3",
        ref: "2",
        data: { amount: 100_000 * UNIT },
      },
      {
        id: "ev-4",
        kind: "expense_executed",
        ledger: 13,
        closedAt: "2026-12-07T09:00:00Z",
        txHash: "tx4",
        ref: "3",
        data: { amount: 450_000 * UNIT },
      },
    ],
    eventSource: "rpc",
    treasury: 100_000_000,
    balances: {},
  };
}

test("selectExpenses filters by budget, accent-insensitive name, cedula digits, and address", () => {
  const state = makeChainState();
  assert.equal(selectExpenses(state, { budget: 1 }).length, 4);
  assert.equal(selectExpenses(state, { budget: 2 }).length, 1);
  assert.equal(selectExpenses(state, { q: "orosi" }).length, 3);
  assert.equal(selectExpenses(state, { q: "887766" }).length, 2);
  assert.equal(selectExpenses(state, { q: SUP_B.toLowerCase() }).length, 2);
});

test("buildReport aggregates Executed, Delivered, and Withheld payments and totals", () => {
  const state = makeChainState();
  const report = buildReport(state, state.expenses);

  assert.equal(report.payments.length, 4);
  assert.equal(report.payments[2].kind, "retencion");
  assert.equal(report.payments[2].amount, 100_000);

  // Paid = (2M - 200k) + 1M + (500k - 50k) = 3,250,000; only Executed (#1) keeps retained = 200k
  assert.equal(report.totalPaid, 3_250_000);
  assert.equal(report.totalRetained, 200_000);
  assert.equal(report.byLine.length, 2);
  assert.equal(report.bySupplier.length, 2);
  assert.equal(report.byMonth.length, 1);
  assert.equal(report.byMonth[0].key, "2026-12");
});

test("paymentsCsv writes BOM header and escapes commas and quotes", () => {
  const state = makeChainState();
  const report = buildReport(state, state.expenses);
  const csv = paymentsCsv(report);

  assert.ok(csv.startsWith("\ufefffecha,tipo,gasto,presupuesto,"));
  const lines = csv.trim().split("\n");
  assert.equal(lines.length, 5);
  assert.ok(csv.includes('"Constructora Orosí, S.A."'));
  assert.ok(csv.includes('"Bacheo, tramo ""norte"""'));
  assert.ok(csv.includes('"Asfaltos ""Valle"" Ltda."'));
});
