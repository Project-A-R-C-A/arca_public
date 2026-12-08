# Infraestructura y stack

## Hackathon (hasta el 8 de diciembre)

```
 Navegador ──► Next.js (Vercel) ──► Stellar RPC (Testnet) ──► Contrato Aerarium
                  │   server actions firman con           │      └─ paga con SAC (CRC de prueba)
                  │   cuentas de Testnet (.env.local)     └─ getEvents: línea de tiempo
                  └─► Motor de riesgo (opcional, RISK_ENGINE_URL); si no está, reglas base en TS
```

| Pieza | Tecnología | Dónde corre | Costo |
|---|---|---|---|
| Contrato | Rust, soroban-sdk 26, Stellar CLI 26 | Stellar Testnet | 0 |
| Dinero | Stellar Asset Contract de un activo `CRC` de prueba | Stellar Testnet | 0 |
| Web | Next.js 16.5 (App Router, Cache Components), React 19, Tailwind 4, `@stellar/stellar-sdk` 17 | Vercel (Hobby) | 0 |
| Lectura de datos | Simulación de llamadas de lectura + `getEvents` del RPC público | RPC público de Testnet | 0 |
| Riesgo | Reglas en TypeScript (`apps/web/src/lib/risk.ts`) | Dentro de la web | 0 |
| Motor de IA (opcional) | Lo decide Oscar Wu. Cumple `POST /score` | Railway o Render | 0–5 USD |
| Repo y CI | GitHub (`Project-A-R-C-A/arca_public`) | — | 0 |

**No hay base de datos:** la fuente de verdad es el contrato. Ojo: el RPC público guarda los eventos unos 7 días. Para la demo alcanza; para producción hace falta un indexador propio (va en el sprint).

## Sprint del Instaward (30 días)

| Pieza | Cambio |
|---|---|
| Contratos | Se separan en Registro de identidad, Presupuesto y Gastos; multi-firma para aprobar |
| Firma | Stellar Wallets Kit (Freighter, xBull…) y passkeys para usuarios no cripto |
| Indexador | Servicio que guarda los eventos en Postgres (Neon o Supabase) para el histórico y las búsquedas |
| IA | Motor con datos de SICOP y explicación con un LLM |
| Hosting | Vercel Pro si hace falta, RPC dedicado si el público se queda corto |

Presupuesto de infraestructura del sprint: **USD 300** (ver [SCOPE-OF-WORK.md](SCOPE-OF-WORK.md)).

## Variables de entorno de la web

`apps/web/.env.local` (lo genera `scripts/deploy-testnet.sh`; git lo ignora):

| Variable | Qué es |
|---|---|
| `AERARIUM_CONTRACT_ID` | Solo de referencia. La web toma el ID de `apps/web/src/lib/deployment.json`, que el script copia |
| `CONTRALORIA_SECRET` | Llave de Testnet del órgano fiscalizador (admin) |
| `MUNI_SECRET` / `ONG_SECRET` | Llaves de Testnet de las dos instituciones ejecutoras |
| `RISK_ENGINE_URL` | URL del motor de IA. Vacía = reglas base |
