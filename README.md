# Aerarium

**Presupuestos programables sobre Stellar.** El dinero de un fondo público o de cooperación solo puede pagarse a proveedores autorizados, contra la partida correcta y dentro del plazo. Una IA marca lo que hay que revisar y cualquier persona puede verificar cada pago en la cadena.

Proyecto para la **Pura Vida Hackathon 2026** (Oppia Labs × Stellar × BAF).

- [La idea, el problema y los clientes](docs/IDEA.md)
- [MVP de la hackathon](docs/MVP.md)
- [Reparto del equipo](docs/EQUIPO.md)
- [Scope of work para Instawards (borrador)](docs/SCOPE-OF-WORK.md)

## Estructura

```
contracts/aerarium/    Contrato Soroban (Rust): identidad, presupuestos, gastos y pagos
apps/web/              Web Next.js: Contraloría, Institución, Proveedor, Explorador (Oscar)
services/risk-engine/  Motor de riesgo con IA (Python + FastAPI) (Oscar Wu)
scripts/               Despliegue en Testnet y datos de demo
docs/                  Idea, MVP, equipo y scope of work
```

## Contrato

Necesitás Rust, el target `wasm32v1-none` y el [Stellar CLI](https://developers.stellar.org/docs/tools/cli).

```bash
cargo test                # 15 tests: ciclo completo y cada validación
stellar contract build    # genera target/wasm32v1-none/release/aerarium.wasm
```

Flujo: `register_actor` → `create_budget` → `approve_budget` → `request_expense` → `review_expense` (con puntaje de IA) → `execute_expense` (paga con un activo de Stellar) → `close_budget`.

## Licencia

MIT
