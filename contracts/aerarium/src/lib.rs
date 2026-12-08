#![no_std]
//! Aerarium — control presupuestario programable sobre Stellar.
//!
//! Un solo contrato cubre el ciclo de compras públicas del MVP:
//! registro de actores → presupuesto por partidas → solicitud de gasto →
//! aprobación con puntaje de riesgo (IA) → pago al proveedor → acta de
//! recepción, que libera la retención.
//!
//! Las "unidades presupuestarias" son saldos internos por partida: no existe
//! ninguna función para transferirlas, así que no pueden circular ni venderse.
//! El dinero real (un activo de Stellar, p. ej. un colón de prueba) solo sale
//! del contrato cuando un gasto aprobado se ejecuta.

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, token, Address, BytesN,
    Env, String, Vec,
};

/// Puntaje a partir del cual un gasto se considera de riesgo alto y exige
/// una justificación del fiscalizador para aprobarlo.
pub const HIGH_RISK: u32 = 70;

/// Parte de cada pago (en puntos básicos) que el contrato retiene hasta que
/// la institución firma el acta de recepción: 1000 = 10 %.
pub const RETENTION_BPS: i128 = 1_000;

const DAY_IN_LEDGERS: u32 = 17_280;
const TTL_THRESHOLD: u32 = 30 * DAY_IN_LEDGERS;
const TTL_EXTEND_TO: u32 = 120 * DAY_IN_LEDGERS;

// ───────────────────────────── Tipos ─────────────────────────────

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Role {
    /// Autoridad presupuestaria: crea presupuestos (Hacienda, Asamblea, CGR).
    Authority,
    /// Institución ejecutora: solicita y ejecuta gastos.
    Institution,
    /// Proveedor adjudicado: recibe pagos.
    Supplier,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Actor {
    pub role: Role,
    pub name: String,
    /// Cédula jurídica u otro identificador público.
    pub legal_id: String,
    pub active: bool,
}

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum BudgetStatus {
    Draft,
    Approved,
    Closed,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Budget {
    pub id: u64,
    pub name: String,
    pub institution: Address,
    pub created_by: Address,
    pub fiscal_year: u32,
    pub total: i128,
    /// Marca de tiempo (segundos) en que vencen las unidades presupuestarias.
    pub expires_at: u64,
    pub status: BudgetStatus,
    pub line_codes: Vec<String>,
}

/// Partida presupuestaria (p. ej. "5.02.02 Vías de comunicación").
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Line {
    pub code: String,
    pub allocated: i128,
    /// Monto reservado por solicitudes pendientes o aprobadas.
    pub committed: i128,
    /// Monto ya pagado.
    pub spent: i128,
}

impl Line {
    pub fn available(&self) -> i128 {
        self.allocated - self.committed - self.spent
    }
}

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum ExpenseStatus {
    Requested,
    Approved,
    Rejected,
    /// Pagado, con la retención todavía en el contrato.
    Executed,
    /// Acta de recepción firmada: la retención se pagó al proveedor.
    Delivered,
    /// La entrega falló: la retención volvió a la partida.
    Withheld,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Expense {
    pub id: u64,
    pub budget_id: u64,
    pub line_code: String,
    pub supplier: Address,
    pub amount: i128,
    /// SHA-256 de la factura; el PDF vive fuera de la cadena.
    pub invoice_hash: BytesN<32>,
    pub description: String,
    pub status: ExpenseStatus,
    /// Puntaje de riesgo 0–100 calculado por el motor de IA.
    pub risk_score: u32,
    pub note: String,
    /// Monto retenido al pagar, pendiente del acta de recepción.
    pub retained: i128,
    /// SHA-256 del acta de recepción, cuando se firma.
    pub delivery_hash: Option<BytesN<32>>,
    pub requested_at: u64,
    pub updated_at: u64,
}

#[contracttype]
#[derive(Clone)]
enum DataKey {
    Admin,
    Token,
    NextBudgetId,
    NextExpenseId,
    Actor(Address),
    Budget(u64),
    Line(u64, String),
    Expense(u64),
    Invoice(BytesN<32>),
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    NotAuthorized = 1,
    ActorAlreadyRegistered = 2,
    ActorNotFound = 3,
    WrongRole = 4,
    ActorInactive = 5,
    InvalidAmount = 6,
    BudgetNotFound = 7,
    BudgetNotDraft = 8,
    BudgetNotApproved = 9,
    BudgetExpired = 10,
    AllocationExceedsTotal = 11,
    LineNotFound = 12,
    DuplicateLine = 13,
    InsufficientBudget = 14,
    InvoiceAlreadyUsed = 15,
    ExpenseNotFound = 16,
    InvalidExpenseStatus = 17,
    InvalidRiskScore = 18,
    JustificationRequired = 19,
    InvalidExpiry = 20,
    JustificationRequiredToWithhold = 21,
}

// ──────────────────────────── Eventos ────────────────────────────
// Los indexa el backend para el explorador público y el motor de IA.

#[contractevent]
pub struct ActorRegistered {
    #[topic]
    pub actor: Address,
    pub role: Role,
    pub name: String,
}

#[contractevent]
pub struct ActorRevoked {
    #[topic]
    pub actor: Address,
}

#[contractevent]
pub struct BudgetCreated {
    #[topic]
    pub budget_id: u64,
    #[topic]
    pub institution: Address,
    pub total: i128,
    pub fiscal_year: u32,
}

#[contractevent]
pub struct BudgetApproved {
    #[topic]
    pub budget_id: u64,
    pub total: i128,
}

#[contractevent]
pub struct BudgetModified {
    #[topic]
    pub budget_id: u64,
    pub from_line: String,
    pub to_line: String,
    pub amount: i128,
}

#[contractevent]
pub struct BudgetClosed {
    #[topic]
    pub budget_id: u64,
    /// Unidades no ejecutadas que se "queman" al cerrar el período.
    pub burned: i128,
}

#[contractevent]
pub struct ExpenseRequested {
    #[topic]
    pub expense_id: u64,
    #[topic]
    pub budget_id: u64,
    pub supplier: Address,
    pub line_code: String,
    pub amount: i128,
    pub invoice_hash: BytesN<32>,
}

#[contractevent]
pub struct ExpenseReviewed {
    #[topic]
    pub expense_id: u64,
    pub approved: bool,
    pub risk_score: u32,
    pub note: String,
}

#[contractevent]
pub struct AdminChanged {
    pub old_admin: Address,
    pub new_admin: Address,
}

#[contractevent]
pub struct ExpenseExecuted {
    #[topic]
    pub expense_id: u64,
    #[topic]
    pub supplier: Address,
    /// Lo que recibió el proveedor ahora (el monto menos la retención).
    pub amount: i128,
    pub retained: i128,
}

#[contractevent]
pub struct DeliveryConfirmed {
    #[topic]
    pub expense_id: u64,
    #[topic]
    pub supplier: Address,
    /// Retención liberada al proveedor.
    pub amount: i128,
    pub delivery_hash: BytesN<32>,
}

#[contractevent]
pub struct RetentionWithheld {
    #[topic]
    pub expense_id: u64,
    /// Retención que vuelve a la partida.
    pub amount: i128,
    pub reason: String,
}

// ─────────────────────────── Contrato ────────────────────────────

#[contract]
pub struct Aerarium;

#[contractimpl]
impl Aerarium {
    /// `admin` es el órgano fiscalizador (Contraloría). `payment_token` es el
    /// activo de Stellar con el que se paga a proveedores.
    pub fn __constructor(env: Env, admin: Address, payment_token: Address) {
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage()
            .instance()
            .set(&DataKey::Token, &payment_token);
        env.storage().instance().set(&DataKey::NextBudgetId, &1u64);
        env.storage().instance().set(&DataKey::NextExpenseId, &1u64);
    }

    // ── Administración ──

    /// Pasa la administración a otra cuenta. Firman la actual y la nueva, así
    /// no se puede entregar a una dirección mal escrita.
    pub fn set_admin(env: Env, new_admin: Address) {
        let old_admin = admin(&env);
        old_admin.require_auth();
        new_admin.require_auth();
        env.storage().instance().set(&DataKey::Admin, &new_admin);
        AdminChanged {
            old_admin,
            new_admin,
        }
        .publish(&env);
    }

    /// Reemplaza el código del contrato sin cambiar su dirección ni sus datos.
    pub fn upgrade(env: Env, new_wasm_hash: BytesN<32>) {
        admin(&env).require_auth();
        env.deployer().update_current_contract_wasm(new_wasm_hash);
    }

    /// Renueva el TTL del contrato, de un presupuesto y de sus partidas para
    /// que no se archiven. Cualquiera puede pagarlo: no cambia ningún dato.
    pub fn extend_budget_ttl(env: Env, budget_id: u64) -> Result<(), Error> {
        env.storage()
            .instance()
            .extend_ttl(TTL_THRESHOLD, TTL_EXTEND_TO);
        let budget = load_budget(&env, budget_id)?;
        let storage = env.storage().persistent();
        storage.extend_ttl(&DataKey::Budget(budget_id), TTL_THRESHOLD, TTL_EXTEND_TO);
        for code in budget.line_codes.iter() {
            storage.extend_ttl(
                &DataKey::Line(budget_id, code),
                TTL_THRESHOLD,
                TTL_EXTEND_TO,
            );
        }
        Ok(())
    }

    /// Renueva el TTL de un gasto. Cualquiera puede pagarlo.
    pub fn extend_expense_ttl(env: Env, expense_id: u64) -> Result<(), Error> {
        load_expense(&env, expense_id)?;
        env.storage().persistent().extend_ttl(
            &DataKey::Expense(expense_id),
            TTL_THRESHOLD,
            TTL_EXTEND_TO,
        );
        Ok(())
    }

    // ── Identidad ──

    pub fn register_actor(
        env: Env,
        actor: Address,
        role: Role,
        name: String,
        legal_id: String,
    ) -> Result<(), Error> {
        admin(&env).require_auth();
        let key = DataKey::Actor(actor.clone());
        if env.storage().persistent().has(&key) {
            return Err(Error::ActorAlreadyRegistered);
        }
        let record = Actor {
            role,
            name: name.clone(),
            legal_id,
            active: true,
        };
        set_persistent(&env, &key, &record);
        ActorRegistered { actor, role, name }.publish(&env);
        Ok(())
    }

    pub fn revoke_actor(env: Env, actor: Address) -> Result<(), Error> {
        admin(&env).require_auth();
        let key = DataKey::Actor(actor.clone());
        let mut record: Actor = get_persistent(&env, &key).ok_or(Error::ActorNotFound)?;
        record.active = false;
        set_persistent(&env, &key, &record);
        ActorRevoked { actor }.publish(&env);
        Ok(())
    }

    pub fn get_actor(env: Env, actor: Address) -> Option<Actor> {
        get_persistent(&env, &DataKey::Actor(actor))
    }

    pub fn is_authorized(env: Env, actor: Address, role: Role) -> bool {
        require_role(&env, &actor, role).is_ok()
    }

    // ── Presupuestos ──

    /// La autoridad presupuestaria crea un presupuesto en borrador, con sus
    /// partidas. La suma de partidas no puede superar el total.
    pub fn create_budget(
        env: Env,
        authority: Address,
        institution: Address,
        name: String,
        fiscal_year: u32,
        total: i128,
        expires_at: u64,
        lines: Vec<(String, i128)>,
    ) -> Result<u64, Error> {
        authority.require_auth();
        require_role(&env, &authority, Role::Authority)?;
        require_role(&env, &institution, Role::Institution)?;
        if total <= 0 {
            return Err(Error::InvalidAmount);
        }
        if expires_at <= env.ledger().timestamp() {
            return Err(Error::InvalidExpiry);
        }

        let id = next_id(&env, DataKey::NextBudgetId);
        let mut codes: Vec<String> = Vec::new(&env);
        let mut allocated_sum: i128 = 0;
        for (code, amount) in lines.iter() {
            if amount < 0 {
                return Err(Error::InvalidAmount);
            }
            if codes.contains(&code) {
                return Err(Error::DuplicateLine);
            }
            allocated_sum = allocated_sum
                .checked_add(amount)
                .ok_or(Error::InvalidAmount)?;
            codes.push_back(code.clone());
            let line = Line {
                code: code.clone(),
                allocated: amount,
                committed: 0,
                spent: 0,
            };
            set_persistent(&env, &DataKey::Line(id, code), &line);
        }
        if allocated_sum > total {
            return Err(Error::AllocationExceedsTotal);
        }

        let budget = Budget {
            id,
            name,
            institution: institution.clone(),
            created_by: authority,
            fiscal_year,
            total,
            expires_at,
            status: BudgetStatus::Draft,
            line_codes: codes,
        };
        set_persistent(&env, &DataKey::Budget(id), &budget);
        BudgetCreated {
            budget_id: id,
            institution,
            total,
            fiscal_year,
        }
        .publish(&env);
        Ok(id)
    }

    /// La Contraloría aprueba el presupuesto: desde ahí las unidades
    /// presupuestarias quedan emitidas y se pueden ejecutar.
    pub fn approve_budget(env: Env, budget_id: u64) -> Result<(), Error> {
        admin(&env).require_auth();
        let mut budget = load_budget(&env, budget_id)?;
        if budget.status != BudgetStatus::Draft {
            return Err(Error::BudgetNotDraft);
        }
        budget.status = BudgetStatus::Approved;
        set_persistent(&env, &DataKey::Budget(budget_id), &budget);
        BudgetApproved {
            budget_id,
            total: budget.total,
        }
        .publish(&env);
        Ok(())
    }

    /// Modificación presupuestaria: mover saldo libre entre partidas. Solo la
    /// Contraloría puede hacerlo; la institución no mueve recursos sola.
    pub fn modify_budget(
        env: Env,
        budget_id: u64,
        from_code: String,
        to_code: String,
        amount: i128,
    ) -> Result<(), Error> {
        admin(&env).require_auth();
        if amount <= 0 {
            return Err(Error::InvalidAmount);
        }
        let budget = load_budget(&env, budget_id)?;
        if budget.status == BudgetStatus::Closed {
            return Err(Error::BudgetNotApproved);
        }
        let mut from = load_line(&env, budget_id, &from_code)?;
        let mut to = load_line(&env, budget_id, &to_code)?;
        if from.available() < amount {
            return Err(Error::InsufficientBudget);
        }
        from.allocated -= amount;
        to.allocated += amount;
        set_persistent(&env, &DataKey::Line(budget_id, from_code.clone()), &from);
        set_persistent(&env, &DataKey::Line(budget_id, to_code.clone()), &to);
        BudgetModified {
            budget_id,
            from_line: from_code,
            to_line: to_code,
            amount,
        }
        .publish(&env);
        Ok(())
    }

    /// Cierra el período. Lo no ejecutado se reporta como quemado; lo que sigue
    /// comprometido (retenciones pendientes) no se quema: se puede liquidar
    /// después con el acta de recepción o retenerlo.
    pub fn close_budget(env: Env, budget_id: u64) -> Result<i128, Error> {
        admin(&env).require_auth();
        let mut budget = load_budget(&env, budget_id)?;
        if budget.status != BudgetStatus::Approved {
            return Err(Error::BudgetNotApproved);
        }
        let mut used: i128 = 0;
        for code in budget.line_codes.iter() {
            let line = load_line(&env, budget_id, &code)?;
            used += line.spent + line.committed;
        }
        let burned = budget.total - used;
        budget.status = BudgetStatus::Closed;
        set_persistent(&env, &DataKey::Budget(budget_id), &budget);
        BudgetClosed { budget_id, burned }.publish(&env);
        Ok(burned)
    }

    pub fn get_budget(env: Env, budget_id: u64) -> Option<Budget> {
        get_persistent(&env, &DataKey::Budget(budget_id))
    }

    pub fn get_line(env: Env, budget_id: u64, code: String) -> Option<Line> {
        get_persistent(&env, &DataKey::Line(budget_id, code))
    }

    /// El fiscalizador cancela un pago que todavía no se ejecutó (solicitado o
    /// aprobado) y libera lo que tenía reservado en la partida. Sirve sobre todo
    /// cuando el presupuesto se cerró o venció y ese pago ya no puede salir.
    pub fn cancel_expense(env: Env, expense_id: u64, reason: String) -> Result<(), Error> {
        admin(&env).require_auth();
        if reason.len() == 0 {
            return Err(Error::JustificationRequired);
        }
        let mut expense = load_expense(&env, expense_id)?;
        if expense.status != ExpenseStatus::Requested && expense.status != ExpenseStatus::Approved {
            return Err(Error::InvalidExpenseStatus);
        }
        let mut line = load_line(&env, expense.budget_id, &expense.line_code)?;
        line.committed -= expense.amount;
        set_persistent(
            &env,
            &DataKey::Line(expense.budget_id, expense.line_code.clone()),
            &line,
        );

        expense.status = ExpenseStatus::Rejected;
        expense.note = reason.clone();
        expense.updated_at = env.ledger().timestamp();
        set_persistent(&env, &DataKey::Expense(expense_id), &expense);
        ExpenseReviewed {
            expense_id,
            approved: false,
            risk_score: expense.risk_score,
            note: reason,
        }
        .publish(&env);
        Ok(())
    }

    // ── Gastos ──

    /// La institución solicita un pago a un proveedor contra una partida.
    /// Aquí se aplican las validaciones obligatorias del protocolo.
    pub fn request_expense(
        env: Env,
        institution: Address,
        budget_id: u64,
        line_code: String,
        supplier: Address,
        amount: i128,
        invoice_hash: BytesN<32>,
        description: String,
    ) -> Result<u64, Error> {
        institution.require_auth();
        require_role(&env, &institution, Role::Institution)?;
        require_role(&env, &supplier, Role::Supplier)?;
        if amount <= 0 {
            return Err(Error::InvalidAmount);
        }
        let budget = load_live_budget(&env, budget_id)?;
        if budget.institution != institution {
            return Err(Error::NotAuthorized);
        }
        let invoice_key = DataKey::Invoice(invoice_hash.clone());
        if env.storage().persistent().has(&invoice_key) {
            return Err(Error::InvoiceAlreadyUsed);
        }
        let mut line = load_line(&env, budget_id, &line_code)?;
        if line.available() < amount {
            return Err(Error::InsufficientBudget);
        }

        line.committed += amount;
        set_persistent(&env, &DataKey::Line(budget_id, line_code.clone()), &line);

        let id = next_id(&env, DataKey::NextExpenseId);
        set_persistent(&env, &invoice_key, &id);
        let now = env.ledger().timestamp();
        let expense = Expense {
            id,
            budget_id,
            line_code: line_code.clone(),
            supplier: supplier.clone(),
            amount,
            invoice_hash: invoice_hash.clone(),
            description,
            status: ExpenseStatus::Requested,
            risk_score: 0,
            note: String::from_str(&env, ""),
            retained: 0,
            delivery_hash: None,
            requested_at: now,
            updated_at: now,
        };
        set_persistent(&env, &DataKey::Expense(id), &expense);
        ExpenseRequested {
            expense_id: id,
            budget_id,
            supplier,
            line_code,
            amount,
            invoice_hash,
        }
        .publish(&env);
        Ok(id)
    }

    /// La Contraloría revisa la solicitud con el puntaje del motor de IA.
    /// Un gasto de riesgo alto solo se aprueba con una justificación escrita.
    pub fn review_expense(
        env: Env,
        expense_id: u64,
        approve: bool,
        risk_score: u32,
        note: String,
    ) -> Result<(), Error> {
        admin(&env).require_auth();
        if risk_score > 100 {
            return Err(Error::InvalidRiskScore);
        }
        let mut expense = load_expense(&env, expense_id)?;
        if expense.status != ExpenseStatus::Requested {
            return Err(Error::InvalidExpenseStatus);
        }
        if approve && risk_score >= HIGH_RISK && note.len() == 0 {
            return Err(Error::JustificationRequired);
        }

        if approve {
            expense.status = ExpenseStatus::Approved;
        } else {
            let mut line = load_line(&env, expense.budget_id, &expense.line_code)?;
            line.committed -= expense.amount;
            set_persistent(
                &env,
                &DataKey::Line(expense.budget_id, expense.line_code.clone()),
                &line,
            );
            expense.status = ExpenseStatus::Rejected;
        }
        expense.risk_score = risk_score;
        expense.note = note.clone();
        expense.updated_at = env.ledger().timestamp();
        set_persistent(&env, &DataKey::Expense(expense_id), &expense);
        ExpenseReviewed {
            expense_id,
            approved: approve,
            risk_score,
            note,
        }
        .publish(&env);
        Ok(())
    }

    /// La institución ejecuta un gasto aprobado: el contrato paga al proveedor
    /// con el activo de Stellar, menos la retención, que queda reservada en la
    /// partida hasta el acta de recepción.
    pub fn execute_expense(env: Env, institution: Address, expense_id: u64) -> Result<(), Error> {
        institution.require_auth();
        require_role(&env, &institution, Role::Institution)?;
        let mut expense = load_expense(&env, expense_id)?;
        if expense.status != ExpenseStatus::Approved {
            return Err(Error::InvalidExpenseStatus);
        }
        let budget = load_live_budget(&env, expense.budget_id)?;
        if budget.institution != institution {
            return Err(Error::NotAuthorized);
        }
        // El proveedor pudo ser inhabilitado entre la aprobación y el pago.
        require_role(&env, &expense.supplier, Role::Supplier)?;

        let retained = expense
            .amount
            .checked_mul(RETENTION_BPS)
            .ok_or(Error::InvalidAmount)?
            / 10_000;
        let paid = expense.amount - retained;

        // La retención sigue comprometida en la partida: no se puede volver a gastar.
        let mut line = load_line(&env, expense.budget_id, &expense.line_code)?;
        line.committed -= paid;
        line.spent += paid;
        set_persistent(
            &env,
            &DataKey::Line(expense.budget_id, expense.line_code.clone()),
            &line,
        );

        expense.status = ExpenseStatus::Executed;
        expense.retained = retained;
        expense.updated_at = env.ledger().timestamp();
        set_persistent(&env, &DataKey::Expense(expense_id), &expense);

        pay(&env, &expense.supplier, paid);
        ExpenseExecuted {
            expense_id,
            supplier: expense.supplier,
            amount: paid,
            retained,
        }
        .publish(&env);
        Ok(())
    }

    /// La institución firma el acta de recepción (su SHA-256): confirma que el
    /// bien o servicio se entregó y el contrato le paga la retención al
    /// proveedor. Un acta no se puede reutilizar, igual que una factura.
    pub fn confirm_delivery(
        env: Env,
        institution: Address,
        expense_id: u64,
        delivery_hash: BytesN<32>,
    ) -> Result<(), Error> {
        institution.require_auth();
        require_role(&env, &institution, Role::Institution)?;
        let mut expense = load_expense(&env, expense_id)?;
        if expense.status != ExpenseStatus::Executed {
            return Err(Error::InvalidExpenseStatus);
        }
        let budget = load_budget(&env, expense.budget_id)?;
        if budget.institution != institution {
            return Err(Error::NotAuthorized);
        }
        let doc_key = DataKey::Invoice(delivery_hash.clone());
        if env.storage().persistent().has(&doc_key) {
            return Err(Error::InvoiceAlreadyUsed);
        }
        set_persistent(&env, &doc_key, &expense_id);

        let amount = expense.retained;
        let mut line = load_line(&env, expense.budget_id, &expense.line_code)?;
        line.committed -= amount;
        line.spent += amount;
        set_persistent(
            &env,
            &DataKey::Line(expense.budget_id, expense.line_code.clone()),
            &line,
        );

        expense.status = ExpenseStatus::Delivered;
        expense.delivery_hash = Some(delivery_hash.clone());
        expense.updated_at = env.ledger().timestamp();
        set_persistent(&env, &DataKey::Expense(expense_id), &expense);

        if amount > 0 {
            pay(&env, &expense.supplier, amount);
        }
        DeliveryConfirmed {
            expense_id,
            supplier: expense.supplier,
            amount,
            delivery_hash,
        }
        .publish(&env);
        Ok(())
    }

    /// El fiscalizador retiene definitivamente la retención de un gasto cuya
    /// entrega falló. El monto vuelve a la partida y el motivo queda en la cadena.
    pub fn withhold_retention(env: Env, expense_id: u64, reason: String) -> Result<(), Error> {
        admin(&env).require_auth();
        if reason.len() == 0 {
            return Err(Error::JustificationRequiredToWithhold);
        }
        let mut expense = load_expense(&env, expense_id)?;
        if expense.status != ExpenseStatus::Executed {
            return Err(Error::InvalidExpenseStatus);
        }
        let amount = expense.retained;
        let mut line = load_line(&env, expense.budget_id, &expense.line_code)?;
        line.committed -= amount;
        set_persistent(
            &env,
            &DataKey::Line(expense.budget_id, expense.line_code.clone()),
            &line,
        );

        expense.status = ExpenseStatus::Withheld;
        expense.note = reason.clone();
        expense.updated_at = env.ledger().timestamp();
        set_persistent(&env, &DataKey::Expense(expense_id), &expense);
        RetentionWithheld {
            expense_id,
            amount,
            reason,
        }
        .publish(&env);
        Ok(())
    }

    pub fn get_expense(env: Env, expense_id: u64) -> Option<Expense> {
        get_persistent(&env, &DataKey::Expense(expense_id))
    }

    /// Devuelve el id del gasto que ya usó esta factura, si existe.
    pub fn invoice_used(env: Env, invoice_hash: BytesN<32>) -> Option<u64> {
        get_persistent(&env, &DataKey::Invoice(invoice_hash))
    }

    /// Cantidad de presupuestos y gastos creados (los ids van de 1 a n).
    pub fn counts(env: Env) -> (u64, u64) {
        let budgets: u64 = env
            .storage()
            .instance()
            .get(&DataKey::NextBudgetId)
            .unwrap();
        let expenses: u64 = env
            .storage()
            .instance()
            .get(&DataKey::NextExpenseId)
            .unwrap();
        (budgets - 1, expenses - 1)
    }

    pub fn admin(env: Env) -> Address {
        admin(&env)
    }

    pub fn payment_token(env: Env) -> Address {
        env.storage().instance().get(&DataKey::Token).unwrap()
    }
}

// ─────────────────────────── Auxiliares ──────────────────────────

fn pay(env: &Env, to: &Address, amount: i128) {
    let token_id: Address = env.storage().instance().get(&DataKey::Token).unwrap();
    token::Client::new(env, &token_id).transfer(&env.current_contract_address(), to, &amount);
}

fn admin(env: &Env) -> Address {
    env.storage().instance().get(&DataKey::Admin).unwrap()
}

fn next_id(env: &Env, key: DataKey) -> u64 {
    let id: u64 = env.storage().instance().get(&key).unwrap();
    env.storage().instance().set(&key, &(id + 1));
    env.storage()
        .instance()
        .extend_ttl(TTL_THRESHOLD, TTL_EXTEND_TO);
    id
}

fn set_persistent<V>(env: &Env, key: &DataKey, value: &V)
where
    V: soroban_sdk::IntoVal<Env, soroban_sdk::Val>,
{
    env.storage().persistent().set(key, value);
    env.storage()
        .persistent()
        .extend_ttl(key, TTL_THRESHOLD, TTL_EXTEND_TO);
}

fn get_persistent<V>(env: &Env, key: &DataKey) -> Option<V>
where
    V: soroban_sdk::TryFromVal<Env, soroban_sdk::Val>,
{
    env.storage().persistent().get(key)
}

fn require_role(env: &Env, actor: &Address, role: Role) -> Result<(), Error> {
    let record: Actor =
        get_persistent(env, &DataKey::Actor(actor.clone())).ok_or(Error::ActorNotFound)?;
    if !record.active {
        return Err(Error::ActorInactive);
    }
    if record.role != role {
        return Err(Error::WrongRole);
    }
    Ok(())
}

fn load_budget(env: &Env, id: u64) -> Result<Budget, Error> {
    get_persistent(env, &DataKey::Budget(id)).ok_or(Error::BudgetNotFound)
}

/// Presupuesto aprobado y dentro de su período fiscal.
fn load_live_budget(env: &Env, id: u64) -> Result<Budget, Error> {
    let budget = load_budget(env, id)?;
    if budget.status != BudgetStatus::Approved {
        return Err(Error::BudgetNotApproved);
    }
    if env.ledger().timestamp() > budget.expires_at {
        return Err(Error::BudgetExpired);
    }
    Ok(budget)
}

fn load_line(env: &Env, budget_id: u64, code: &String) -> Result<Line, Error> {
    get_persistent(env, &DataKey::Line(budget_id, code.clone())).ok_or(Error::LineNotFound)
}

fn load_expense(env: &Env, id: u64) -> Result<Expense, Error> {
    get_persistent(env, &DataKey::Expense(id)).ok_or(Error::ExpenseNotFound)
}

mod test;
