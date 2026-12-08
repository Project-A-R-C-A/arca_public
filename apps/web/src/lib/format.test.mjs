import assert from "node:assert/strict";
import { test } from "node:test";

import {
  CONTRACT_ERRORS,
  CONTRACT_ERRORS_EN,
  EXPLORER,
  addrUrl,
  contractError,
  crc,
  crcShort,
  eventLabel,
  paidAmount,
  pct,
  publicStatus,
  shortAddr,
  statusLabel,
  txUrl,
} from "./format.ts";

test("crc and crcShort format colones in ES and EN", () => {
  assert.match(crc(850_000, "es"), /850/);
  assert.match(crc(850_000, "en"), /850,000/);
  assert.equal(crcShort(25_000_000, "es"), "₡25M");
  assert.equal(crcShort(4_500_000, "es"), "₡4,5M");
  assert.equal(crcShort(4_500_000, "en"), "₡4.5M");
  assert.equal(crcShort(-2_500_000, "en"), "₡-2.5M");
  assert.match(crcShort(850_000, "en"), /850,000/);
});

test("pct handles positive totals and zero division", () => {
  assert.equal(pct(25, 100), 25);
  assert.equal(pct(1, 3), 33);
  assert.equal(pct(50, 0), 0);
  assert.equal(pct(50, -10), 0);
});

test("shortAddr truncates long Stellar addresses and leaves short strings intact", () => {
  const addr = "GDPLWDXCWI7JPUCUZDX4JUMRJ6JZ4XY5TF75THTXRZRO7JHWNHVHECFB";
  assert.equal(shortAddr(addr), "GDPL…ECFB");
  assert.equal(shortAddr("SHORT"), "SHORT");
});

test("paidAmount calculates disbursed amounts across every expense status", () => {
  assert.equal(paidAmount({ status: "Requested", amount: 1_000, retained: 0 }), 0);
  assert.equal(paidAmount({ status: "Approved", amount: 1_000, retained: 0 }), 0);
  assert.equal(paidAmount({ status: "Rejected", amount: 1_000, retained: 0 }), 0);
  assert.equal(paidAmount({ status: "Executed", amount: 1_000, retained: 100 }), 900);
  assert.equal(paidAmount({ status: "Withheld", amount: 1_000, retained: 100 }), 900);
  assert.equal(paidAmount({ status: "Delivered", amount: 1_000, retained: 100 }), 1_000);
});

test("txUrl and addrUrl build Stellar Expert testnet links", () => {
  assert.equal(txUrl("abc123"), `${EXPLORER}/tx/abc123`);
  assert.equal(addrUrl("CBG2TVSVPHTX"), `${EXPLORER}/contract/CBG2TVSVPHTX`);
  assert.equal(addrUrl("GDPLWDXCWI7J"), `${EXPLORER}/account/GDPLWDXCWI7J`);
});

test("statusLabel and eventLabel support es, en and unknown fallbacks", () => {
  assert.equal(statusLabel("Requested", "es"), "Pendiente");
  assert.equal(statusLabel("Requested", "en"), "Pending");
  assert.equal(statusLabel("Executed", "en"), "90% paid");
  assert.equal(statusLabel("CustomStatus", "es"), "CustomStatus");

  assert.equal(eventLabel("admin_changed", "es"), "Cambio de administrador");
  assert.equal(eventLabel("admin_changed", "en"), "Admin handover");
  assert.equal(eventLabel("delivery_confirmed", "es"), "Acta de recepción");
  assert.equal(eventLabel("delivery_confirmed", "en"), "Delivery receipt");
  assert.equal(eventLabel("unknown_event", "en"), "unknown_event");
});

test("contractError defines codes 1..21 in both Spanish and English", () => {
  for (let code = 1; code <= 21; code++) {
    assert.ok(CONTRACT_ERRORS[code], `missing ES error code ${code}`);
    assert.ok(CONTRACT_ERRORS_EN[code], `missing EN error code ${code}`);
    assert.equal(contractError(code, "es"), CONTRACT_ERRORS[code]);
    assert.equal(contractError(code, "en"), CONTRACT_ERRORS_EN[code]);
  }
  assert.equal(contractError(999, "es"), undefined);
  assert.equal(contractError(999, "en"), undefined);
});

test("publicStatus maps statuses to citizen-facing pending, rejected or paid badges", () => {
  assert.equal(publicStatus("Requested", "es").label, "Pendiente");
  assert.equal(publicStatus("Approved", "en").label, "Pending");
  assert.equal(publicStatus("Rejected", "es").label, "Rechazado");
  assert.equal(publicStatus("Rejected", "en").label, "Rejected");
  assert.equal(publicStatus("Executed", "es").label, "Pagado");
  assert.equal(publicStatus("Delivered", "en").label, "Paid");
});
