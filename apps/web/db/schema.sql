-- Base de datos de Arca: un índice de los eventos del contrato.
--
-- La fuente de verdad sigue siendo el contrato en Stellar. Esta base existe
-- porque el RPC público solo guarda los eventos unos 7 días: el indexador los
-- copia acá para tener el historial completo, búsquedas y reportes.
-- Se puede borrar y reconstruir desde la cadena mientras el RPC aún tenga los
-- eventos. Es idempotente: correrla dos veces no rompe nada.

create table if not exists chain_events (
  id          text primary key,          -- id del evento en el RPC (orden total)
  contract_id text        not null,
  ledger      integer     not null,
  closed_at   timestamptz not null,
  tx_hash     text        not null,
  kind        text        not null,      -- actor_registered, expense_executed, …
  ref         text        not null default '',  -- primer topic: id del presupuesto/gasto o dirección del actor
  party       text,                      -- segundo topic de dirección, si lo hay
  data        jsonb       not null default '{}'::jsonb,
  indexed_at  timestamptz not null default now()
);

create index if not exists chain_events_contract_ledger on chain_events (contract_id, ledger);
create index if not exists chain_events_kind_ref on chain_events (contract_id, kind, ref);

-- Hasta dónde leyó el indexador, por contrato.
create table if not exists indexer_state (
  contract_id text primary key,
  cursor      text,
  last_ledger integer     not null default 0,
  updated_at  timestamptz not null default now()
);

-- ───────────── Vistas para reportes y para el motor de IA ─────────────

-- Cada solicitud con su revisión, su pago (90 %) y su acta de recepción (montos en colones).
drop view if exists v_expenses;
create view v_expenses with (security_invoker = true) as
select
  r.contract_id,
  r.ref::bigint                                   as expense_id,
  (r.data->>'budget_id')::bigint                  as budget_id,
  r.data->>'supplier'                             as supplier,
  r.data->>'line_code'                            as line_code,
  round((r.data->>'amount')::numeric / 10000000, 2) as amount_crc,
  r.data->>'invoice_hash'                         as invoice_hash,
  r.closed_at                                     as requested_at,
  rv.closed_at                                    as reviewed_at,
  (rv.data->>'approved')::boolean                 as approved,
  (rv.data->>'risk_score')::int                   as risk_score,
  nullif(rv.data->>'note', '')                    as note,
  x.closed_at                                     as paid_at,
  x.tx_hash                                       as payment_tx,
  round(coalesce((x.data->>'retained')::numeric, 0) / 10000000, 2) as retained_crc,
  d.closed_at                                     as delivered_at,
  d.data->>'delivery_hash'                        as delivery_hash,
  w.data->>'reason'                               as withheld_reason
from chain_events r
left join chain_events rv on rv.contract_id = r.contract_id and rv.kind = 'expense_reviewed' and rv.ref = r.ref
left join chain_events x  on x.contract_id  = r.contract_id and x.kind  = 'expense_executed' and x.ref  = r.ref
left join chain_events d  on d.contract_id  = r.contract_id and d.kind  = 'delivery_confirmed' and d.ref  = r.ref
left join chain_events w  on w.contract_id  = r.contract_id and w.kind  = 'retention_withheld' and w.ref  = r.ref
where r.kind = 'expense_requested';

-- Cuánto recibió cada proveedor: pagos del 90 % más retenciones liberadas por acta.
drop view if exists v_supplier_totals;
create view v_supplier_totals with (security_invoker = true) as
select
  contract_id,
  coalesce(party, data->>'supplier')               as supplier,
  count(*) filter (where kind = 'expense_executed') as payments,
  round(sum((data->>'amount')::numeric) / 10000000, 2) as total_crc,
  max(closed_at)                                   as last_payment_at
from chain_events
where kind in ('expense_executed', 'delivery_confirmed')
group by contract_id, coalesce(party, data->>'supplier');

-- Historia de cada presupuesto (creación, aprobación, modificaciones, cierre).
drop view if exists v_budget_history;
create view v_budget_history with (security_invoker = true) as
select contract_id, ref::bigint as budget_id, kind, closed_at, tx_hash, party, data
from chain_events
where kind like 'budget\_%'
order by contract_id, budget_id, ledger;

-- Actores tal como los registró el contrato, con su estado actual.
drop view if exists v_actors;
create view v_actors with (security_invoker = true) as
select distinct on (r.contract_id, r.ref)
  r.contract_id,
  r.ref                                            as address,
  r.data->>'name'                                  as name,
  r.data->>'role'                                  as role,
  r.closed_at                                      as registered_at,
  exists (
    select 1 from chain_events v
    where v.contract_id = r.contract_id and v.kind = 'actor_revoked' and v.ref = r.ref
  )                                                as revoked
from chain_events r
where r.kind = 'actor_registered'
order by r.contract_id, r.ref, r.ledger desc;

-- ───────────── Acceso ─────────────
-- Solo el servidor de Arca entra, directo por Postgres. La API pública de Supabase
-- (llaves anon y publishable) no puede leer ni escribir nada.
alter table chain_events enable row level security;
alter table indexer_state enable row level security;
revoke all on chain_events, indexer_state, v_expenses, v_supplier_totals, v_budget_history, v_actors from anon, authenticated;

-- Cuentas de la web (login y registro). A diferencia de lo anterior, esta tabla
-- NO se reconstruye desde la cadena: no la borres junto con el índice.
-- Una cuenta nueva queda 'pending' hasta que el fiscalizador le asigna un rol.
create table if not exists users (
  id            uuid        primary key default gen_random_uuid(),
  email         text        not null unique,
  name          text        not null,
  password_hash text        not null,
  role          text        check (role in ('Admin', 'Authority', 'Institution', 'Supplier')),
  slug          text,                      -- muni, ong, autoridad, cooperacion (según el rol)
  status        text        not null default 'pending' check (status in ('pending', 'active', 'rejected')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check (status <> 'active' or role is not null)
);

-- Guarda hashes de contraseñas: igual que el índice, solo el servidor entra.
alter table users enable row level security;
revoke all on users from anon, authenticated;
