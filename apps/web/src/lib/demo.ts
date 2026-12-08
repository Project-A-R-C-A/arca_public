// La demo pública: un presupuesto de la municipalidad contra el que cualquiera puede intentar pagar.
// Cada "pago correcto" consume ₡2M de la partida. Para que la demo no se quede sin saldo, cuando la
// partida baja del mínimo se crea y aprueba en la cadena un presupuesto nuevo con las mismas reglas.
import { depositToTreasury, EXECUTORS, FUNDERS, getChainState, invoke, signers, sv } from "./chain";
import type { Budget, ChainState } from "./types";

export const DEMO_LINE = "5.02.02 Vías de comunicación";
export const DEMO_PAYMENT = 2_000_000;
const MIN_AVAILABLE = 10_000_000;
const TEMPLATE = {
  name: "Infraestructura vial 2026",
  total: 100_000_000,
  lines: [
    { code: DEMO_LINE, amount: 80_000_000 },
    { code: "1.08.05 Mantenimiento de vías", amount: 20_000_000 },
  ],
};

const usable = (b: Budget, now: number) =>
  b.institution === EXECUTORS.muni.address && b.status === "Approved" && b.expiresAt > now && b.lines.some((l) => l.code === DEMO_LINE);

/** El presupuesto que muestra la demo: el más nuevo de la municipalidad que sigue vigente. */
export function demoBudget(s: ChainState): Budget | undefined {
  const now = Date.now();
  return s.budgets.filter((b) => usable(b, now)).sort((a, b) => b.id - a.id)[0];
}

let renewing: Promise<void> | null = null;

/** Si la partida de la demo ya no alcanza, crea y aprueba otro presupuesto igual. Solo uno a la vez. */
export async function ensureDemoFunds(): Promise<void> {
  const s = await getChainState();
  const b = demoBudget(s);
  const line = b?.lines.find((l) => l.code === DEMO_LINE);
  if (line && line.available >= MIN_AVAILABLE) return;
  renewing ??= renew(s).finally(() => {
    renewing = null;
  });
  return renewing;
}

async function renew(s: ChainState) {
  const owed = s.budgets
    .filter((b) => b.status === "Approved")
    .reduce((sum, b) => sum + b.lines.reduce((a, l) => a + l.allocated - l.spent, 0), 0);
  if (s.treasury < owed + TEMPLATE.total) await depositToTreasury(TEMPLATE.total);

  const funder = signers.funder("autoridad");
  const endOfYear = Math.floor(new Date(`${new Date().getFullYear()}-12-31T23:59:59-06:00`).getTime() / 1000);
  const expiresAt = Math.max(endOfYear, Math.floor(Date.now() / 1000) + 30 * 86_400);
  const n = s.budgets.filter((b) => b.institution === EXECUTORS.muni.address).length + 1;
  const created = await invoke(funder, "create_budget", [
    sv.address(FUNDERS.autoridad.address),
    sv.address(EXECUTORS.muni.address),
    sv.str(`${TEMPLATE.name} · tramo ${n}`),
    sv.u32(new Date().getFullYear()),
    sv.colones(TEMPLATE.total),
    sv.u64(expiresAt),
    sv.lines(TEMPLATE.lines),
  ]);
  await invoke(signers.fiscalizador(), "approve_budget", [sv.u64(Number(created.value))]);
}
