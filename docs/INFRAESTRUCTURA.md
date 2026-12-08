# Infraestructura y stack

## Hackathon (hasta el 8 de diciembre)

```
 Navegador ──► Next.js (Vercel) ──► Stellar RPC (Testnet) ──► Contrato de Arca
                  │   server actions firman con           │      └─ paga con SAC (CRC de prueba)
                  │   cuentas de Testnet (.env.local)     └─ getEvents ──► indexador ──► Postgres
                  │                                                       (tablas + vistas SQL)
                  └─► Motor de riesgo (opcional, RISK_ENGINE_URL); si no está, reglas base en TS
```

| Pieza | Tecnología | Dónde corre | Costo |
|---|---|---|---|
| Contrato | Rust, soroban-sdk 26, Stellar CLI 26 | Stellar Testnet | 0 |
| Dinero | Stellar Asset Contract de un activo `CRC` de prueba | Stellar Testnet | 0 |
| Web | Next.js 16.5 (App Router, Cache Components), React 19, Tailwind 4, `@stellar/stellar-sdk` 17 | Vercel (Hobby) | 0 |
| Lectura de datos | Simulación de llamadas de lectura + `getEvents` del RPC público | RPC público de Testnet | 0 |
| Base de datos | Postgres 17 (`postgres` 4 para Node). Esquema en `apps/web/db/schema.sql` | Docker en local; Neon o Supabase gratis en la nube | 0 |
| Riesgo | Reglas en TypeScript (`apps/web/src/lib/risk.ts`) | Dentro de la web | 0 |
| Motor de IA (opcional) | Servicio HTTP de referencia en `services/risk-engine/server.mjs` (`POST /score` y `GET /health`); reemplazable por modelo entrenado | Railway o Render | 0–5 USD |
| Repo y CI | GitHub (`Project-A-R-C-A/arca_public`) | — | 0 |

**La fuente de verdad es el contrato.** Postgres es un índice de sus eventos: el RPC público solo los guarda unos 7 días, así que el indexador los copia para tener el historial, búsquedas y reportes. Se puede borrar y reconstruir.

- Cada vez que una página lee el estado, la web sincroniza los eventos nuevos (`syncEvents()`). Si la base no responde, lee directo del RPC.
- `GET /api/indexer` hace lo mismo para un cron. Si `CRON_SECRET` está definido, pide `Authorization: Bearer <CRON_SECRET>`.
- `GET /api/health` expone el estado del despliegue público (`network`, `contractId`) y banderas de configuración (`dbConfigured`, `authConfigured`, `riskEngineConfigured`).
- Vistas: `v_expenses` (solicitud + revisión + pago), `v_supplier_totals`, `v_budget_history`, `v_actors`.
- Local: `docker run -d --name aerarium-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=aerarium -p 5434:5432 postgres:17` y `pnpm db:migrate` dentro de `apps/web`.

## Sprint del Instaward (30 días)

| Pieza | Cambio |
|---|---|
| Contratos | Se separan en Registro de identidad, Presupuesto y Gastos; multi-firma para aprobar |
| Firma | Stellar Wallets Kit (Freighter, xBull…) y passkeys para usuarios no cripto |
| Indexador | Pasa de correr dentro de la web a un servicio aparte con cron, con la misma base y vistas |
| IA | Motor con datos de SICOP y explicación con un LLM |
| Hosting | Vercel Pro si hace falta, RPC dedicado si el público se queda corto |

Presupuesto de infraestructura del sprint: **USD 300** (ver [SCOPE-OF-WORK.md](SCOPE-OF-WORK.md)).

## Variables de entorno de la web

`apps/web/.env.local` (plantilla en `apps/web/.env.example`, o lo genera `scripts/deploy-testnet.sh`; git lo ignora):

| Variable | Qué es |
|---|---|
| `AERARIUM_CONTRACT_ID` | Solo de referencia. La web toma el ID de `apps/web/src/lib/deployment.json`, que el script copia |
| `CONTRALORIA_SECRET` | Llave de Testnet del órgano fiscalizador (admin) |
| `MUNI_SECRET` / `ONG_SECRET` | Llaves de Testnet de las dos instituciones ejecutoras |
| `AUTORIDAD_SECRET` / `COOPERACION_SECRET` | Llaves de Testnet de los dos financiadores (crean presupuestos) |
| `EMISOR_SECRET` | Emisor del CRC de prueba: acuña los depósitos a la tesorería |
| `DATABASE_URL` | Postgres del indexador y de las cuentas. Vacía = sin base: lee eventos del RPC y no hay login (las páginas por rol mandan a /login) |
| `AUTH_SECRET` | Firma las sesiones de Auth.js. Generala con `openssl rand -base64 32` |
| `SEED_USERS_PASSWORD` | Solo para `pnpm db:seed-users`: contraseña de las cuentas de la demo (`*@arca.demo`) |
| `CRON_SECRET` | Opcional. Protege `GET /api/indexer` |
| `RISK_ENGINE_URL` | URL del motor de IA. Vacía = reglas base |
