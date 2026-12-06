# Arca

> El código todavía usa el nombre anterior, `aerarium` (crate del contrato, wasm y variables).

**Presupuestos programables sobre Stellar.** El dinero de un fondo público o de cooperación solo puede pagarse a proveedores autorizados, contra la partida correcta y dentro del plazo. Una IA marca lo que hay que revisar y cualquier persona puede verificar cada pago en la cadena.

Proyecto para la **Pura Vida Hackathon 2026** (Oppia Labs × Stellar × BAF).

- **Contrato en Testnet:** [`CB432CI5…D66U`](https://stellar.expert/explorer/testnet/contract/CBG2TVSVPHTXSNJBLNPVZFEBBDHBDXKLKTGJMVHQKIT5ZXWCSJZ2VDGR)
- [La idea, el problema y los clientes](docs/IDEA.md)
- [MVP de la hackathon](docs/MVP.md)
- [Reparto del equipo](docs/EQUIPO.md) y [tareas por persona](docs/tareas/)
- [Infraestructura y stack](docs/INFRAESTRUCTURA.md)
- [Scope of work para Instawards (borrador)](docs/SCOPE-OF-WORK.md)
- [Cómo contribuir](docs/CONTRIBUTING.md) · [Contexto para IAs](AGENTS.md)

## Estructura

```
contracts/aerarium/      Contrato Soroban (Rust): identidad, presupuestos, gastos y pagos
apps/web/                Web Next.js: fiscalizador, ejecutor (muni y ONG), proveedor y explorador público
services/risk-engine/    Contrato de API del motor de riesgo con IA
scripts/                 Despliegue en Testnet y datos de demo
deployments/             IDs públicos del despliegue actual
docs/                    Idea, MVP, equipo, tareas, infraestructura y scope of work
```

## Contrato

Necesitás Rust, el target `wasm32v1-none` y el [Stellar CLI](https://developers.stellar.org/docs/tools/cli).

```bash
cargo test                # 19 tests: ciclo completo y cada validación
stellar contract build    # genera target/wasm32v1-none/release/aerarium.wasm
```

Flujo: `register_actor` → `create_budget` → `approve_budget` → `request_expense` → `review_expense` (con puntaje de riesgo) → `execute_expense` (paga con un activo de Stellar) → `close_budget`.

## Web

```bash
cd apps/web
pnpm install
pnpm dev                  # necesita .env.local (ver docs/INFRAESTRUCTURA.md)
```

Recorrido de la demo: `/ejecutor/muni` (pedir un pago) → `/fiscalizador` (aprobar con el puntaje de riesgo) → `/ejecutor/muni` (pagar) → `/explorar/1` (línea de tiempo con cada transacción).

## Despliegue en Testnet

```bash
./scripts/deploy-testnet.sh   # crea cuentas, activo CRC, contrato y datos de demo; escribe apps/web/.env.local
```

Cada corrida crea un contrato **nuevo**. Avisá al equipo antes de correrlo.

## Licencia

MIT
