import type { Locale } from "./i18n";

const crcFormatterEs = new Intl.NumberFormat("es-CR", {
  style: "currency",
  currency: "CRC",
  maximumFractionDigits: 0,
});

const crcFormatterEn = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "CRC",
  maximumFractionDigits: 0,
});

export function crc(v: number, locale: Locale = "es"): string {
  return (locale === "en" ? crcFormatterEn : crcFormatterEs).format(v);
}

/** ₡25M · ₡4,5M · ₡850 000 */
export function crcShort(v: number, locale: Locale = "es"): string {
  if (Math.abs(v) >= 1_000_000) {
    const tag = locale === "en" ? "en-US" : "es-CR";
    return `₡${(v / 1_000_000).toLocaleString(tag, { maximumFractionDigits: 1 })}M`;
  }
  return crc(v, locale);
}

export function pct(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

export function fmtDate(ms: number | string, locale: Locale = "es"): string {
  return new Date(ms).toLocaleString(locale === "en" ? "en-US" : "es-CR", {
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
  Requested: "Pendiente",
  Approved: "Aprobado",
  Rejected: "Rechazado",
  Executed: "Pagado 90 %",
  Delivered: "Entregado",
  Withheld: "Retención denegada",
  Draft: "Borrador",
  Closed: "Cerrado",
};

export const STATUS_LABEL_EN: Record<string, string> = {
  Requested: "Pending",
  Approved: "Approved",
  Rejected: "Rejected",
  Executed: "90% paid",
  Delivered: "Delivered",
  Withheld: "Holdback withheld",
  Draft: "Draft",
  Closed: "Closed",
};

export function statusLabel(status: string, locale: Locale = "es"): string {
  const map = locale === "en" ? STATUS_LABEL_EN : STATUS_LABEL;
  return map[status] ?? status;
}

export const EVENT_LABEL: Record<string, string> = {
  actor_registered: "Actor registrado",
  actor_revoked: "Actor inhabilitado",
  admin_changed: "Cambio de administrador",
  budget_created: "Presupuesto creado",
  budget_approved: "Presupuesto aprobado",
  budget_modified: "Modificación presupuestaria",
  budget_closed: "Presupuesto cerrado",
  expense_requested: "Reglas validadas por el contrato",
  expense_reviewed: "Autorización",
  expense_executed: "Pago ejecutado",
  delivery_confirmed: "Acta de recepción",
  retention_withheld: "Retención denegada",
};

export const EVENT_LABEL_EN: Record<string, string> = {
  actor_registered: "Actor registered",
  actor_revoked: "Actor revoked",
  admin_changed: "Admin handover",
  budget_created: "Budget created",
  budget_approved: "Budget approved",
  budget_modified: "Budget modified",
  budget_closed: "Budget closed",
  expense_requested: "Rules validated by contract",
  expense_reviewed: "Authorization",
  expense_executed: "Payment executed",
  delivery_confirmed: "Delivery receipt",
  retention_withheld: "Holdback withheld",
};

export function eventLabel(event: string, locale: Locale = "es"): string {
  const map = locale === "en" ? EVENT_LABEL_EN : EVENT_LABEL;
  return map[event] ?? event;
}

/** Mensajes en español para los errores del contrato (ver contracts/aerarium/src/lib.rs). */
export const CONTRACT_ERRORS: Record<number, string> = {
  1: "La institución no es dueña de este presupuesto.",
  2: "El actor ya está registrado.",
  3: "El actor (por ejemplo, el proveedor) no está registrado en el protocolo.",
  4: "El actor no tiene el rol requerido.",
  5: "El actor está inhabilitado.",
  6: "Monto inválido.",
  7: "El presupuesto no existe.",
  8: "El presupuesto ya no está en borrador.",
  9: "El presupuesto no está aprobado.",
  10: "El presupuesto venció: su período fiscal terminó.",
  11: "Las partidas suman más que el total.",
  12: "La partida no existe en este presupuesto.",
  13: "Partida duplicada.",
  14: "Presupuesto insuficiente en la partida.",
  15: "Este documento (factura o acta) ya se usó en otro gasto.",
  16: "El gasto no existe.",
  17: "El gasto no está en el estado correcto para esta acción.",
  18: "El puntaje de riesgo debe estar entre 0 y 100.",
  19: "Un gasto de riesgo alto solo se aprueba con una justificación escrita.",
  20: "La fecha de vencimiento ya pasó.",
  21: "Para no liberar la retención hay que escribir el motivo.",
};

export const CONTRACT_ERRORS_EN: Record<number, string> = {
  1: "This institution does not own this budget.",
  2: "This actor is already registered.",
  3: "The actor (for example, the supplier) is not registered in the protocol.",
  4: "The actor does not have the required role.",
  5: "The actor is disabled.",
  6: "Invalid amount.",
  7: "The budget does not exist.",
  8: "The budget is no longer in draft.",
  9: "The budget is not approved.",
  10: "The budget has expired: its fiscal period has ended.",
  11: "Budget lines exceed the total amount.",
  12: "The budget line does not exist in this budget.",
  13: "Duplicate budget line.",
  14: "Insufficient funds in this budget line.",
  15: "This document (invoice or delivery receipt) was already used in another expense.",
  16: "The expense does not exist.",
  17: "The expense is not in the right state for this action.",
  18: "Risk score must be between 0 and 100.",
  19: "A high-risk expense can only be approved with a written justification.",
  20: "The expiration date has already passed.",
  21: "A reason is required to withhold the retention.",
};

export function contractError(code: number, locale: Locale = "es"): string | undefined {
  return (locale === "en" ? CONTRACT_ERRORS_EN : CONTRACT_ERRORS)[code];
}

/** Estado simple para el público: pendiente, rechazado o pagado (los detalles de retención quedan para los sprints). */
export function publicStatus(status: string, locale: Locale = "es"): { label: string; className: string } {
  if (status === "Requested" || status === "Approved") {
    return { label: locale === "en" ? "Pending" : "Pendiente", className: "bg-amber-50 text-amber-800" };
  }
  if (status === "Rejected") {
    return { label: locale === "en" ? "Rejected" : "Rechazado", className: "bg-rose-50 text-rose-800" };
  }
  return { label: locale === "en" ? "Paid" : "Pagado", className: "bg-emerald-50 text-emerald-800" };
}
