const crcFormatter = new Intl.NumberFormat("es-CR", {
  style: "currency",
  currency: "CRC",
  maximumFractionDigits: 0,
});

export function crc(v: number): string {
  return crcFormatter.format(v);
}

/** ₡25M · ₡4,5M · ₡850 000 */
export function crcShort(v: number): string {
  if (Math.abs(v) >= 1_000_000) {
    return `₡${(v / 1_000_000).toLocaleString("en-US", { maximumFractionDigits: 1 })}M`;
  }
  return crc(v);
}

export function pct(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

export function fmtDate(ms: number | string): string {
  return new Date(ms).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Costa_Rica",
  });
}

export function shortAddr(a: string): string {
  return a.length > 12 ? `${a.slice(0, 4)}…${a.slice(-4)}` : a;
}

/** Lo que el proveedor ya recibió de un gasto: el 90 % al pagar y el 10 % con el acta. */
export function paidAmount(e: { status: string; amount: number; retained: number }): number {
  if (e.status === "Delivered") return e.amount;
  if (e.status === "Executed" || e.status === "Withheld") return e.amount - e.retained;
  return 0;
}

export const EXPLORER = "https://stellar.expert/explorer/testnet";
export const txUrl = (h: string) => `${EXPLORER}/tx/${h}`;
export const addrUrl = (a: string) =>
  `${EXPLORER}/${a.startsWith("C") ? "contract" : "account"}/${a}`;

export const STATUS_LABEL: Record<string, string> = {
  Requested: "Pending",
  Approved: "Approved",
  Rejected: "Rejected",
  Executed: "Paid 90%",
  Delivered: "Delivered",
  Withheld: "Retention denied",
  Draft: "Draft",
  Closed: "Closed",
};

export const EVENT_LABEL: Record<string, string> = {
  actor_registered: "Actor registered",
  actor_revoked: "Actor disabled",
  budget_created: "Budget created",
  budget_approved: "Budget approved",
  budget_modified: "Budget modified",
  budget_closed: "Budget closed",
  expense_requested: "Rules validated by the contract",
  expense_reviewed: "Authorization",
  expense_executed: "Payment executed",
  delivery_confirmed: "Delivery receipt",
  retention_withheld: "Retention denied",
};

/** Error messages (English) for the contract errors del contrato (ver contracts/aerarium/src/lib.rs). */
export const CONTRACT_ERRORS: Record<number, string> = {
  1: "The institution does not own this budget.",
  2: "The actor is already registered.",
  3: "The actor (for example, the supplier) is not registered in the protocol.",
  4: "The actor does not have the required role.",
  5: "The actor is disabled.",
  6: "Invalid amount.",
  7: "The budget does not exist.",
  8: "The budget is no longer a draft.",
  9: "The budget is not approved.",
  10: "The budget expired: its fiscal period ended.",
  11: "The budget lines add up to more than the total.",
  12: "The budget line does not exist in this budget.",
  13: "Duplicate budget line.",
  14: "Insufficient budget in the line.",
  15: "This document (invoice or receipt) was already used for another expense.",
  16: "The expense does not exist.",
  17: "The expense is not in the right state for this action.",
  18: "The risk score must be between 0 and 100.",
  19: "A high-risk expense can only be approved with a written justification.",
  20: "The due date has already passed.",
  21: "To deny the retention release you must write the reason.",
};

/** Estado simple para el público: pendiente, rechazado o pagado (los detalles de retención quedan para los sprints). */
export function publicStatus(status: string): { label: string; className: string } {
  if (status === "Requested" || status === "Approved") return { label: "Pending", className: "bg-amber-50 text-amber-800" };
  if (status === "Rejected") return { label: "Rejected", className: "bg-rose-50 text-rose-800" };
  return { label: "Paid", className: "bg-emerald-50 text-emerald-800" };
}
