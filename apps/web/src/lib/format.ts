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
    return `₡${(v / 1_000_000).toLocaleString("es-CR", { maximumFractionDigits: 1 })}M`;
  }
  return crc(v);
}

export function pct(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

export function fmtDate(ms: number | string): string {
  return new Date(ms).toLocaleString("es-CR", {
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

export const EVENT_LABEL: Record<string, string> = {
  actor_registered: "Actor registrado",
  actor_revoked: "Actor inhabilitado",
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

/** Estado simple para el público: pendiente, rechazado o pagado (los detalles de retención quedan para los sprints). */
export function publicStatus(status: string): { label: string; className: string } {
  if (status === "Requested" || status === "Approved") return { label: "Pendiente", className: "bg-amber-50 text-amber-800" };
  if (status === "Rejected") return { label: "Rechazado", className: "bg-rose-50 text-rose-800" };
  return { label: "Pagado", className: "bg-emerald-50 text-emerald-800" };
}
