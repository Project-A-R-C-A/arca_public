#![cfg(test)]

use super::*;
use soroban_sdk::{
    testutils::{Address as _, Ledger},
    token::{StellarAssetClient, TokenClient},
    vec, Address, BytesN, Env, String,
};

const JAN_1: u64 = 1_735_689_600; // 1 ene 2025 00:00 UTC
const YEAR_END: u64 = 1_767_225_599; // 31 dic 2025 23:59:59 UTC
const M: i128 = 1_000_000; // ₡1 millón

struct Setup<'a> {
    env: Env,
    client: AerariumClient<'a>,
    token: TokenClient<'a>,
    authority: Address,
    muni: Address,
    supplier: Address,
    budget_id: u64,
}

fn s(env: &Env, v: &str) -> String {
    String::from_str(env, v)
}

fn invoice(env: &Env, n: u8) -> BytesN<32> {
    BytesN::from_array(env, &[n; 32])
}

/// Presupuesto aprobado de ₡100M con dos partidas para una municipalidad.
fn setup<'a>() -> Setup<'a> {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().set_timestamp(JAN_1);

    let contraloria = Address::generate(&env);
    let sac = env.register_stellar_asset_contract_v2(Address::generate(&env));
    let token_id = sac.address();

    let contract_id = env.register(Aerarium, (contraloria.clone(), token_id.clone()));
    let client = AerariumClient::new(&env, &contract_id);
    StellarAssetClient::new(&env, &token_id).mint(&contract_id, &(100 * M));

    let authority = Address::generate(&env);
    let muni = Address::generate(&env);
    let supplier = Address::generate(&env);
    client.register_actor(
        &authority,
        &Role::Authority,
        &s(&env, "Hacienda"),
        &s(&env, "2-100-042005"),
    );
    client.register_actor(
        &muni,
        &Role::Institution,
        &s(&env, "Municipalidad de San José"),
        &s(&env, "3-014-042058"),
    );
    client.register_actor(
        &supplier,
        &Role::Supplier,
        &s(&env, "Constructora A"),
        &s(&env, "3-101-000001"),
    );

    let budget_id = client.create_budget(
        &authority,
        &muni,
        &s(&env, "Infraestructura vial 2025"),
        &2025,
        &(100 * M),
        &YEAR_END,
        &vec![
            &env,
            (s(&env, "5.02.02"), 80 * M),
            (s(&env, "1.08.05"), 20 * M),
        ],
    );
    client.approve_budget(&budget_id);

    Setup {
        token: TokenClient::new(&env, &token_id),
        env,
        client,
        authority,
        muni,
        supplier,
        budget_id,
    }
}

impl<'a> Setup<'a> {
    fn request(&self, line: &str, amount: i128, inv: u8) -> Result<u64, Error> {
        let e = &self.env;
        match self.client.try_request_expense(
            &self.muni,
            &self.budget_id,
            &s(e, line),
            &self.supplier,
            &amount,
            &invoice(e, inv),
            &s(e, "Reparación ruta 39"),
        ) {
            Ok(Ok(id)) => Ok(id),
            Err(Ok(err)) => Err(err),
            other => panic!("resultado inesperado: {other:?}"),
        }
    }
}

#[test]
fn full_cycle_pays_supplier_and_consumes_line() {
    let t = setup();
    let e = &t.env;
    let id = t.request("5.02.02", 25 * M, 1).unwrap();
    t.client.review_expense(&id, &true, &12, &s(e, ""));
    t.client.execute_expense(&t.muni, &id);

    // Se paga el 90 %; el 10 % queda retenido y comprometido en la partida.
    assert_eq!(t.token.balance(&t.supplier), 22_500_000);
    let line = t.client.get_line(&t.budget_id, &s(e, "5.02.02")).unwrap();
    assert_eq!(
        (line.spent, line.committed, line.available()),
        (22_500_000, 2_500_000, 55 * M)
    );
    let exp = t.client.get_expense(&id).unwrap();
    assert_eq!(
        (exp.status, exp.retained),
        (ExpenseStatus::Executed, 2_500_000)
    );
    assert_eq!(t.client.invoice_used(&invoice(e, 1)), Some(id));
    assert_eq!(t.client.counts(), (1, 1));
}

#[test]
fn rejects_insufficient_budget() {
    let t = setup();
    assert_eq!(
        t.request("1.08.05", 21 * M, 1),
        Err(Error::InsufficientBudget)
    );
}

#[test]
fn pending_requests_reserve_budget() {
    let t = setup();
    t.request("1.08.05", 15 * M, 1).unwrap();
    assert_eq!(
        t.request("1.08.05", 10 * M, 2),
        Err(Error::InsufficientBudget)
    );
}

#[test]
fn rejects_unknown_line() {
    let t = setup();
    assert_eq!(t.request("9.99.99", M, 1), Err(Error::LineNotFound));
}

#[test]
fn rejects_unregistered_or_revoked_supplier() {
    let t = setup();
    let e = &t.env;
    let stranger = Address::generate(e);
    let r = t.client.try_request_expense(
        &t.muni,
        &t.budget_id,
        &s(e, "5.02.02"),
        &stranger,
        &M,
        &invoice(e, 1),
        &s(e, "x"),
    );
    assert_eq!(r, Err(Ok(Error::ActorNotFound)));

    t.client.revoke_actor(&t.supplier);
    assert_eq!(t.request("5.02.02", M, 2), Err(Error::ActorInactive));
}

#[test]
fn rejects_expired_budget() {
    let t = setup();
    t.env.ledger().set_timestamp(YEAR_END + 1);
    assert_eq!(t.request("5.02.02", M, 1), Err(Error::BudgetExpired));
}

#[test]
fn rejects_reused_invoice() {
    let t = setup();
    t.request("5.02.02", M, 7).unwrap();
    assert_eq!(t.request("5.02.02", M, 7), Err(Error::InvoiceAlreadyUsed));
}

#[test]
fn rejects_other_institution_and_wrong_role() {
    let t = setup();
    let e = &t.env;
    let other = Address::generate(e);
    t.client.register_actor(
        &other,
        &Role::Institution,
        &s(e, "Otra muni"),
        &s(e, "3-014-000000"),
    );
    let r = t.client.try_request_expense(
        &other,
        &t.budget_id,
        &s(e, "5.02.02"),
        &t.supplier,
        &M,
        &invoice(e, 1),
        &s(e, "x"),
    );
    assert_eq!(r, Err(Ok(Error::NotAuthorized)));

    // Un proveedor no puede hacerse pasar por institución.
    let r = t.client.try_request_expense(
        &t.supplier,
        &t.budget_id,
        &s(e, "5.02.02"),
        &t.supplier,
        &M,
        &invoice(e, 2),
        &s(e, "x"),
    );
    assert_eq!(r, Err(Ok(Error::WrongRole)));
}

#[test]
fn draft_budget_cannot_be_spent() {
    let t = setup();
    let e = &t.env;
    let draft = t.client.create_budget(
        &t.authority,
        &t.muni,
        &s(e, "Borrador"),
        &2025,
        &(10 * M),
        &YEAR_END,
        &vec![e, (s(e, "5.02.02"), 10 * M)],
    );
    let r = t.client.try_request_expense(
        &t.muni,
        &draft,
        &s(e, "5.02.02"),
        &t.supplier,
        &M,
        &invoice(e, 1),
        &s(e, "x"),
    );
    assert_eq!(r, Err(Ok(Error::BudgetNotApproved)));
}

#[test]
fn allocations_cannot_exceed_total() {
    let t = setup();
    let e = &t.env;
    let r = t.client.try_create_budget(
        &t.authority,
        &t.muni,
        &s(e, "Mal"),
        &2025,
        &(10 * M),
        &YEAR_END,
        &vec![e, (s(e, "a"), 6 * M), (s(e, "b"), 5 * M)],
    );
    assert_eq!(r, Err(Ok(Error::AllocationExceedsTotal)));
}

#[test]
fn high_risk_needs_justification_and_reject_releases_budget() {
    let t = setup();
    let e = &t.env;
    let id = t.request("1.08.05", 15 * M, 1).unwrap();
    assert_eq!(
        t.client.try_review_expense(&id, &true, &94, &s(e, "")),
        Err(Ok(Error::JustificationRequired))
    );

    t.client.review_expense(
        &id,
        &false,
        &94,
        &s(e, "Sobreprecio +233% frente al histórico"),
    );
    assert_eq!(
        t.client
            .get_line(&t.budget_id, &s(e, "1.08.05"))
            .unwrap()
            .available(),
        20 * M
    );
    assert_eq!(
        t.client.try_execute_expense(&t.muni, &id),
        Err(Ok(Error::InvalidExpenseStatus))
    );
}

#[test]
fn unapproved_expense_cannot_be_executed() {
    let t = setup();
    let id = t.request("5.02.02", M, 1).unwrap();
    assert_eq!(
        t.client.try_execute_expense(&t.muni, &id),
        Err(Ok(Error::InvalidExpenseStatus))
    );
}

#[test]
fn modification_moves_free_balance_only() {
    let t = setup();
    let e = &t.env;
    t.request("1.08.05", 15 * M, 1).unwrap();
    assert_eq!(
        t.client
            .try_modify_budget(&t.budget_id, &s(e, "1.08.05"), &s(e, "5.02.02"), &(6 * M)),
        Err(Ok(Error::InsufficientBudget))
    );
    t.client
        .modify_budget(&t.budget_id, &s(e, "1.08.05"), &s(e, "5.02.02"), &(5 * M));
    assert_eq!(
        t.client
            .get_line(&t.budget_id, &s(e, "5.02.02"))
            .unwrap()
            .allocated,
        85 * M
    );
}

#[test]
fn close_reports_burned_units() {
    let t = setup();
    let e = &t.env;
    let id = t.request("5.02.02", 25 * M, 1).unwrap();
    t.client.review_expense(&id, &true, &10, &s(e, ""));
    t.client.execute_expense(&t.muni, &id);
    // La retención pendiente no se quema: sigue comprometida.
    assert_eq!(t.client.close_budget(&t.budget_id), 75 * M);
    assert_eq!(
        t.client.get_budget(&t.budget_id).unwrap().status,
        BudgetStatus::Closed
    );
}

#[test]
fn only_admin_registers_actors() {
    let env = Env::default();
    let admin = Address::generate(&env);
    let token = env
        .register_stellar_asset_contract_v2(Address::generate(&env))
        .address();
    let id = env.register(Aerarium, (admin, token));
    let client = AerariumClient::new(&env, &id);
    // Sin mock_all_auths falta la firma del admin y la llamada falla.
    let r = client.try_register_actor(
        &Address::generate(&env),
        &Role::Supplier,
        &s(&env, "x"),
        &s(&env, "y"),
    );
    assert!(r.is_err());
}

impl<'a> Setup<'a> {
    /// Solicita, aprueba y paga un gasto. Devuelve su id.
    fn paid(&self, amount: i128, inv: u8) -> u64 {
        let id = self.request("5.02.02", amount, inv).unwrap();
        self.client
            .review_expense(&id, &true, &10, &s(&self.env, ""));
        self.client.execute_expense(&self.muni, &id);
        id
    }
}

#[test]
fn delivery_act_releases_retention() {
    let t = setup();
    let e = &t.env;
    let id = t.paid(25 * M, 1);
    t.client.confirm_delivery(&t.muni, &id, &invoice(e, 50));

    assert_eq!(t.token.balance(&t.supplier), 25 * M);
    let line = t.client.get_line(&t.budget_id, &s(e, "5.02.02")).unwrap();
    assert_eq!((line.spent, line.committed), (25 * M, 0));
    let exp = t.client.get_expense(&id).unwrap();
    assert_eq!(exp.status, ExpenseStatus::Delivered);
    assert_eq!(exp.delivery_hash, Some(invoice(e, 50)));
    // El acta queda registrada y no se puede volver a usar.
    assert_eq!(t.client.invoice_used(&invoice(e, 50)), Some(id));
    assert_eq!(
        t.client.try_confirm_delivery(&t.muni, &id, &invoice(e, 51)),
        Err(Ok(Error::InvalidExpenseStatus))
    );
}

#[test]
fn delivery_act_cannot_be_reused_or_signed_by_others() {
    let t = setup();
    let e = &t.env;
    let a = t.paid(10 * M, 1);
    let b = t.paid(10 * M, 2);
    t.client.confirm_delivery(&t.muni, &a, &invoice(e, 50));
    assert_eq!(
        t.client.try_confirm_delivery(&t.muni, &b, &invoice(e, 50)),
        Err(Ok(Error::InvoiceAlreadyUsed))
    );
    // Una factura ya usada tampoco sirve como acta.
    assert_eq!(
        t.client.try_confirm_delivery(&t.muni, &b, &invoice(e, 1)),
        Err(Ok(Error::InvoiceAlreadyUsed))
    );

    let other = Address::generate(e);
    t.client.register_actor(
        &other,
        &Role::Institution,
        &s(e, "Otra muni"),
        &s(e, "3-014-000000"),
    );
    assert_eq!(
        t.client.try_confirm_delivery(&other, &b, &invoice(e, 60)),
        Err(Ok(Error::NotAuthorized))
    );
}

#[test]
fn unpaid_expense_has_no_delivery() {
    let t = setup();
    let id = t.request("5.02.02", M, 1).unwrap();
    assert_eq!(
        t.client
            .try_confirm_delivery(&t.muni, &id, &invoice(&t.env, 50)),
        Err(Ok(Error::InvalidExpenseStatus))
    );
}

#[test]
fn withheld_retention_returns_to_line() {
    let t = setup();
    let e = &t.env;
    let id = t.paid(20 * M, 1);
    assert_eq!(
        t.client.try_withhold_retention(&id, &s(e, "")),
        Err(Ok(Error::JustificationRequiredToWithhold))
    );
    t.client
        .withhold_retention(&id, &s(e, "Obra incompleta según inspección"));

    assert_eq!(t.token.balance(&t.supplier), 18 * M);
    let line = t.client.get_line(&t.budget_id, &s(e, "5.02.02")).unwrap();
    assert_eq!(
        (line.spent, line.committed, line.available()),
        (18 * M, 0, 62 * M)
    );
    let exp = t.client.get_expense(&id).unwrap();
    assert_eq!(exp.status, ExpenseStatus::Withheld);
    assert_eq!(
        t.client.try_confirm_delivery(&t.muni, &id, &invoice(e, 50)),
        Err(Ok(Error::InvalidExpenseStatus))
    );
}

// ───── Robustez: muchos pagos chicos, reglas que cambian a mitad de camino ─────
// Con retención del 10 %: al pagar sale el 90 % y el 10 % sigue comprometido en la partida.

impl<'a> Setup<'a> {
    fn approve_and_pay(&self, id: u64) {
        self.client
            .review_expense(&id, &true, &10, &s(&self.env, ""));
        self.client.execute_expense(&self.muni, &id);
    }
}

#[test]
fn many_small_requests_cannot_exceed_line() {
    // Partida de ₡20M: veinte pagos de ₡1M pasan (diez pagados, diez pendientes),
    // el veintiuno no, aunque cada uno por separado sea "chico".
    let t = setup();
    for n in 0..20u8 {
        let id = t.request("1.08.05", M, n + 1).unwrap();
        if n % 2 == 0 {
            t.approve_and_pay(id);
        }
    }
    assert_eq!(t.request("1.08.05", M, 99), Err(Error::InsufficientBudget));
    let line = t
        .client
        .get_line(&t.budget_id, &s(&t.env, "1.08.05"))
        .unwrap();
    // 10 pagados: ₡9M gastados + ₡1M retenidos; 10 pendientes: ₡10M reservados.
    assert_eq!(
        (line.spent, line.committed, line.available()),
        (9 * M, 11 * M, 0)
    );
}

#[test]
fn rejected_request_frees_budget_for_the_next_one() {
    let t = setup();
    let id = t.request("1.08.05", 20 * M, 1).unwrap();
    assert_eq!(t.request("1.08.05", M, 2), Err(Error::InsufficientBudget));
    t.client
        .review_expense(&id, &false, &80, &s(&t.env, "No corresponde"));
    let next = t.request("1.08.05", 20 * M, 3).unwrap();
    t.approve_and_pay(next);
    assert_eq!(t.token.balance(&t.supplier), 18 * M);
}

#[test]
fn an_expense_is_paid_only_once() {
    let t = setup();
    let id = t.request("5.02.02", 5 * M, 1).unwrap();
    t.approve_and_pay(id);
    assert_eq!(
        t.client.try_execute_expense(&t.muni, &id),
        Err(Ok(Error::InvalidExpenseStatus))
    );
    assert_eq!(
        t.client.try_review_expense(&id, &false, &0, &s(&t.env, "")),
        Err(Ok(Error::InvalidExpenseStatus))
    );
    assert_eq!(t.token.balance(&t.supplier), 4_500_000);
}

#[test]
fn modification_while_pending_keeps_the_reservation() {
    // Cambio de regla a mitad de camino: mover saldo libre no toca lo reservado.
    let t = setup();
    let e = &t.env;
    let id = t.request("1.08.05", 15 * M, 1).unwrap();
    t.client
        .modify_budget(&t.budget_id, &s(e, "1.08.05"), &s(e, "5.02.02"), &(5 * M));
    assert_eq!(t.request("1.08.05", M, 2), Err(Error::InsufficientBudget));
    t.approve_and_pay(id);
    let line = t.client.get_line(&t.budget_id, &s(e, "1.08.05")).unwrap();
    assert_eq!(
        (line.allocated, line.spent, line.committed, line.available()),
        (15 * M, 13_500_000, 1_500_000, 0)
    );
}

#[test]
fn supplier_revoked_after_approval_is_not_paid() {
    let t = setup();
    let id = t.request("5.02.02", 5 * M, 1).unwrap();
    t.client.review_expense(&id, &true, &10, &s(&t.env, ""));
    t.client.revoke_actor(&t.supplier);
    assert!(t.client.try_execute_expense(&t.muni, &id).is_err());
    assert_eq!(t.token.balance(&t.supplier), 0);
}

#[test]
fn budget_expired_after_approval_is_not_paid() {
    let t = setup();
    let id = t.request("5.02.02", 5 * M, 1).unwrap();
    t.client.review_expense(&id, &true, &10, &s(&t.env, ""));
    t.env.ledger().set_timestamp(YEAR_END + 1);
    assert_eq!(
        t.client.try_execute_expense(&t.muni, &id),
        Err(Ok(Error::BudgetExpired))
    );
}

#[test]
fn closed_budget_blocks_pending_payments() {
    let t = setup();
    let id = t.request("5.02.02", 5 * M, 1).unwrap();
    t.client.review_expense(&id, &true, &10, &s(&t.env, ""));
    // Lo reservado por el pago aprobado no se quema: solo lo que nadie usó.
    assert_eq!(t.client.close_budget(&t.budget_id), 95 * M);
    assert_eq!(
        t.client.try_execute_expense(&t.muni, &id),
        Err(Ok(Error::BudgetNotApproved))
    );
    assert_eq!(t.request("5.02.02", M, 2), Err(Error::BudgetNotApproved));
}

#[test]
fn zero_or_negative_amounts_are_rejected() {
    let t = setup();
    assert_eq!(t.request("5.02.02", 0, 1), Err(Error::InvalidAmount));
    assert_eq!(t.request("5.02.02", -M, 2), Err(Error::InvalidAmount));
}

#[test]
fn admin_handover_needs_both_and_moves_powers() {
    let t = setup();
    let e = &t.env;
    let new_admin = Address::generate(e);
    t.client.set_admin(&new_admin);
    // Firmaron la administración saliente y la entrante.
    let auths = e.auths();
    assert_eq!(auths.len(), 2);
    assert!(auths.iter().any(|(a, _)| *a == new_admin));
    assert_eq!(t.client.admin(), new_admin);
}

#[test]
fn cancel_releases_an_approved_payment_after_close() {
    let t = setup();
    let e = &t.env;
    let id = t.request("5.02.02", 5 * M, 1).unwrap();
    t.client.review_expense(&id, &true, &10, &s(e, ""));
    t.client.close_budget(&t.budget_id);

    assert_eq!(
        t.client.try_cancel_expense(&id, &s(e, "")),
        Err(Ok(Error::JustificationRequired))
    );
    t.client
        .cancel_expense(&id, &s(e, "El presupuesto cerró antes del pago"));

    let line = t.client.get_line(&t.budget_id, &s(e, "5.02.02")).unwrap();
    assert_eq!(line.committed, 0);
    let exp = t.client.get_expense(&id).unwrap();
    assert_eq!(exp.status, ExpenseStatus::Rejected);
    assert_eq!(
        t.client.try_execute_expense(&t.muni, &id),
        Err(Ok(Error::InvalidExpenseStatus))
    );
}

#[test]
fn executed_payment_cannot_be_cancelled() {
    let t = setup();
    let e = &t.env;
    let id = t.request("5.02.02", 5 * M, 1).unwrap();
    t.client.review_expense(&id, &true, &10, &s(e, ""));
    t.client.execute_expense(&t.muni, &id);
    assert_eq!(
        t.client.try_cancel_expense(&id, &s(e, "tarde")),
        Err(Ok(Error::InvalidExpenseStatus))
    );
}

#[test]
fn anyone_can_extend_ttl() {
    let t = setup();
    let e = &t.env;
    let id = t.request("5.02.02", 5 * M, 1).unwrap();
    // Avanza el ledger hasta que el TTL quede bajo el umbral.
    let now = e.ledger().sequence();
    e.ledger().set_sequence_number(now + 100 * DAY_IN_LEDGERS);
    t.client.extend_budget_ttl(&t.budget_id);
    t.client.extend_expense_ttl(&id);
    let seq = e.ledger().sequence();
    e.as_contract(&t.client.address, || {
        use soroban_sdk::testutils::storage::Persistent as _;
        let p = e.storage().persistent();
        assert_eq!(p.get_ttl(&DataKey::Budget(t.budget_id)), TTL_EXTEND_TO);
        assert_eq!(
            p.get_ttl(&DataKey::Line(t.budget_id, s(e, "1.08.05"))),
            TTL_EXTEND_TO
        );
        assert_eq!(p.get_ttl(&DataKey::Expense(id)), TTL_EXTEND_TO);
    });
    assert!(seq > now);
    assert_eq!(
        t.client.try_extend_budget_ttl(&99),
        Err(Ok(Error::BudgetNotFound))
    );
}

#[test]
fn retention_overflow_is_an_error_not_a_panic() {
    let t = setup();
    let e = &t.env;
    let huge = i128::MAX / 2;
    let big = t.client.create_budget(
        &t.authority,
        &t.muni,
        &s(e, "Enorme"),
        &2025,
        &huge,
        &YEAR_END,
        &vec![e, (s(e, "9.99"), huge)],
    );
    t.client.approve_budget(&big);
    let id = t.client.request_expense(
        &t.muni,
        &big,
        &s(e, "9.99"),
        &t.supplier,
        &huge,
        &invoice(e, 9),
        &s(e, "x"),
    );
    t.client.review_expense(&id, &true, &10, &s(e, ""));
    assert_eq!(
        t.client.try_execute_expense(&t.muni, &id),
        Err(Ok(Error::InvalidAmount))
    );
}

#[test]
fn cancel_requested_expense_releases_reservation_and_rejects_invalid_calls() {
    let t = setup();
    let e = &t.env;
    let id = t.request("5.02.02", 5 * M, 1).unwrap();

    t.client
        .cancel_expense(&id, &s(e, "Solicitud duplicada"));

    let line = t.client.get_line(&t.budget_id, &s(e, "5.02.02")).unwrap();
    assert_eq!(line.committed, 0);

    let exp = t.client.get_expense(&id).unwrap();
    assert_eq!(exp.status, ExpenseStatus::Rejected);
    assert_eq!(exp.note, s(e, "Solicitud duplicada"));

    assert_eq!(
        t.client.try_cancel_expense(&id, &s(e, "otra vez")),
        Err(Ok(Error::InvalidExpenseStatus))
    );
    assert_eq!(
        t.client.try_cancel_expense(&999, &s(e, "no existe")),
        Err(Ok(Error::ExpenseNotFound))
    );
}

#[test]
fn extend_expense_ttl_rejects_unknown_id() {
    let t = setup();
    let e = &t.env;
    assert_eq!(
        t.client.try_extend_expense_ttl(&999),
        Err(Ok(Error::ExpenseNotFound))
    );

    let id = t.request("5.02.02", 5 * M, 1).unwrap();
    let now = e.ledger().sequence();
    e.ledger().set_sequence_number(now + 100 * DAY_IN_LEDGERS);
    t.client.extend_expense_ttl(&id);
    e.as_contract(&t.client.address, || {
        use soroban_sdk::testutils::storage::Persistent as _;
        let p = e.storage().persistent();
        assert_eq!(p.get_ttl(&DataKey::Expense(id)), TTL_EXTEND_TO);
    });
}
