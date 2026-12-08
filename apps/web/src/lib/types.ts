export type Role = "Authority" | "Institution" | "Supplier" | "Admin";
export type BudgetStatus = "Draft" | "Approved" | "Closed";
/** Executed: pagado con la retención pendiente. Delivered: acta firmada. Withheld: retención denegada. */
export type ExpenseStatus = "Requested" | "Approved" | "Rejected" | "Executed" | "Delivered" | "Withheld";

export interface Actor {
  address: string;
  role: Role;
  name: string;
  legalId: string;
  active: boolean;
}

export interface Line {
  code: string;
  allocated: number;
  committed: number;
  spent: number;
  available: number;
}

export interface Budget {
  id: number;
  name: string;
  institution: string;
  createdBy: string;
  fiscalYear: number;
  total: number;
  expiresAt: number;
  status: BudgetStatus;
  lines: Line[];
}

export interface Expense {
  id: number;
  budgetId: number;
  lineCode: string;
  supplier: string;
  amount: number;
  invoiceHash: string;
  description: string;
  status: ExpenseStatus;
  riskScore: number;
  note: string;
  /** Monto retenido al pagar hasta el acta de recepción (10 %). */
  retained: number;
  /** SHA-256 del acta de recepción, si ya se firmó. */
  deliveryHash: string | null;
  requestedAt: number;
  updatedAt: number;
}

export interface ChainEvent {
  id: string;
  kind: string;
  ledger: number;
  closedAt: string;
  txHash: string;
  ref: string;
  data: Record<string, string | number | boolean>;
}

export interface ChainState {
  contractId: string;
  actors: Record<string, Actor>;
  budgets: Budget[];
  expenses: Expense[];
  events: ChainEvent[];
  /** "db": historial completo desde Postgres; "rpc": solo los últimos ~7 días. */
  eventSource: "db" | "rpc";
  treasury: number;
  balances: Record<string, number>;
}

export interface RiskSignal {
  type: string;
  detail: string;
  weight: number;
}

export interface RiskResult {
  score: number;
  level: "bajo" | "medio" | "alto";
  signals: RiskSignal[];
  explanation: string;
  recommendedAction: string;
  source: "motor-ia" | "reglas-base";
}
