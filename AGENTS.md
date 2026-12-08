# AGENTS.md — contexto para cualquier IA que trabaje en Arca

Leé esto entero antes de tocar código. Si sos Claude, Cursor, Copilot o Codex: este archivo es la fuente de verdad del proyecto.

## Qué es

**Arca: presupuestos programables sobre Stellar.** Quien entrega dinero con un fin (un fondo público, la cooperación internacional, una fundación) pierde la trazabilidad apenas lo transfiere. Arca ata cada colón a una **partida**, un **plazo** y **proveedores autorizados**:

1. El **contrato** (Soroban) rechaza el pago que rompe las reglas: sin saldo, partida inexistente, proveedor no registrado, presupuesto vencido, factura repetida.
2. La **IA** le pone un puntaje de riesgo a cada solicitud (sobreprecio, fraccionamiento, concentración de proveedor…). No decide: una persona aprueba o rechaza, y si el riesgo es ≥ 70 tiene que justificarlo por escrito. Esa nota queda en la cadena.
3. El **pago** sale del contrato al proveedor con un activo de Stellar. Cualquiera lo verifica en stellar.expert.

**No es una herramienta para la Contraloría.** Es una plataforma para varios clientes: cooperación internacional, ONG y fundaciones, gobiernos locales, entes que transfieren fondos y fideicomisos. La Contraloría valida el modelo. Detalle en [docs/IDEA.md](docs/IDEA.md).

Proyecto para la **Pura Vida Hackathon 2026** (Oppia Labs × Stellar × BAF), entrega **martes 8 dic 2026, 11:59 p. m.**, y para aplicar a un **Instaward** de Stellar (USD 5.000, sprint de 30 días).

## Roles de la demo

| Rol en el contrato | En la demo | Qué hace |
|---|---|---|
| Admin | Órgano fiscalizador | Registra actores, aprueba presupuestos, revisa gastos, modifica partidas |
| Authority | Autoridad Presupuestaria (fondo público) y Fondo de Cooperación Verde (donante) | Crea presupuestos para una institución |
| Institution | Municipalidad de Santa Aurora y Fundación Raíces Verdes (ONG) | Solicita pagos y los ejecuta |
| Supplier | 4 empresas ficticias | Recibe los pagos |

La **municipalidad** y la **ONG** son dos clientes de ejemplo: el mismo protocolo sirve para un presupuesto público y para un fondo de cooperación. **Todos los nombres son ficticios.**

## Estructura

```
contracts/aerarium/      Contrato Soroban en Rust (soroban-sdk 26). Un solo contrato, 34 tests.
apps/web/                Next.js 16.5 + Tailwind 4 + @stellar/stellar-sdk. Lee y escribe en Testnet.
  src/lib/chain.ts       Lectura del contrato (simulación), estado de la demo e invoke firmado
  src/lib/events.ts      Lectura de eventos del RPC (getEvents, paginado)
  src/lib/indexer.ts     Copia los eventos a Postgres (si hay DATABASE_URL)
  src/lib/risk.ts        Reglas base de riesgo en TypeScript (respaldo del motor de IA)
  src/app/actions.ts     Server actions: todas las funciones del contrato
  src/app/api/health     GET con estado del despliegue público y configuración
  src/app/api/indexer    GET que sincroniza eventos (para un cron)
  src/app/*              Páginas: /, /login, /signup, /explorar, /explorar/[id], /fiscalizador (+ /presupuestos, /actores),
                         /financiador/[slug], /ejecutor/[slug], /proveedor
  db/schema.sql          Tablas y vistas SQL (idempotente). Se aplica con `pnpm db:migrate`
services/risk-engine/    Servicio HTTP de referencia (`server.mjs`) y contrato `POST /score`
scripts/deploy-testnet.sh  Despliega todo en Testnet y carga los datos de demo
deployments/testnet.json   IDs públicos del despliegue actual (sin secretos)
docs/                    Idea, MVP, equipo, tareas por persona, infraestructura, scope of work
```

## Cómo correrlo

```bash
# Contrato
cargo test
stellar contract build

# Web (necesita apps/web/.env.local: copiá apps/web/.env.example, pedíselo a Josué Valles o corré el script de despliegue)
cd apps/web && cp .env.example .env.local && pnpm install && pnpm test && pnpm dev

# Base de datos (opcional: sin DATABASE_URL la web lee eventos directo del RPC)
docker run -d --name aerarium-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=aerarium -p 5434:5432 postgres:17
echo 'DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5434/aerarium' >> apps/web/.env.local
cd apps/web && pnpm db:migrate

# Cuentas (login): necesita DATABASE_URL y AUTH_SECRET. Crea una cuenta activa por rol (*@arca.demo)
SEED_USERS_PASSWORD='…' pnpm db:seed-users

# Motor de riesgo de referencia (opcional)
node --test services/risk-engine/server.test.mjs
node services/risk-engine/server.mjs
```

Login y registro: Auth.js (Credentials) en `src/auth.ts`, reglas en `src/lib/auth-rules.ts` (`pnpm test`). Una cuenta nueva queda pendiente hasta que el fiscalizador le da un rol en `/fiscalizador/actores`. Toda server action que firma valida la sesión (`requireSigner`).

La base es un **índice** de los eventos del contrato, no la fuente de verdad: se puede borrar y reconstruir. Existe porque el RPC público solo guarda eventos unos 7 días. Vistas para reportes y para el motor de IA: `v_expenses`, `v_supplier_totals`, `v_budget_history`, `v_actors`.

El despliegue actual está en [deployments/testnet.json](deployments/testnet.json). Volver a correr `scripts/deploy-testnet.sh` crea **otro** contrato con datos nuevos: avisá al equipo antes.

## Reglas

- **Solo Testnet.** Nunca llaves ni activos de mainnet. Los secretos van en `apps/web/.env.local`, que git ignora. Nunca los pegues en código, issues ni PRs.
- **Datos ficticios.** No usar nombres de instituciones, empresas ni personas reales en la demo.
- **La interfaz va en español** (voseo costarricense: "probá", "pedíselo") con selector ES/EN en la UI. Código, nombres de variables y commits pueden ir en inglés o español, pero consistentes dentro de cada archivo.
- **La IA no decide.** Nada en la web aprueba automáticamente por el puntaje.
- **Next.js 16.5 no es el que conocés.** Antes de escribir código de Next, leé la guía en `apps/web/node_modules/next/dist/docs/`. Con `cacheComponents: true`:
  - Todo lo que lee la cadena va dentro de `<Suspense>` o en una función con `"use cache"`.
  - Las páginas usan `liveChainState()` (lee en cada request); `getChainState()` usa `cacheTag("chain")`. Después de escribir en el contrato, llamá a `updateTag("chain")` (en route handlers: `revalidateTag("chain", "max")`).
  - `params` es una Promise.
- **Cambios en el contrato:** si cambiás la interfaz pública (funciones, tipos, errores), actualizá `apps/web/src/lib/chain.ts`, `format.ts` (mapa de errores) y los tests. Un contrato nuevo hay que desplegarlo de nuevo con el script.

## Cómo trabajamos

- **Una rama y un PR por tarea**, contra `main`. Nombres: `feat/…`, `fix/…`, `docs/…`.
- PR corto: qué cambia, cómo se probó y una captura si toca la interfaz.
- Antes del PR: `cargo test` si tocaste el contrato; `pnpm test`, `pnpm exec tsc --noEmit` y `pnpm build` si tocaste la web.
- Josué Valles revisa y hace merge. No hagas push directo a `main`.

Tareas de cada persona: [docs/tareas/](docs/tareas/). Flujo completo: [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md).
