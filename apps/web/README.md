# Aerarium · web

Next.js 16.5 + Tailwind 4 + `@stellar/stellar-sdk`. Lee el contrato en Stellar Testnet y escribe en él con server actions.

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm build
```

Necesita `.env.local` (lo genera `scripts/deploy-testnet.sh` o te lo pasa Josué Valles). Detalle en [docs/INFRAESTRUCTURA.md](../../docs/INFRAESTRUCTURA.md).

| Ruta | Quién | Qué hace |
|---|---|---|
| `/` | Todos | Landing con estadísticas en vivo |
| `/explorar`, `/explorar/[id]` | Ciudadanía | Presupuestos, solicitudes y línea de tiempo con cada transacción |
| `/fiscalizador` | Órgano fiscalizador | Pendientes con puntaje de riesgo; aprobar o rechazar con nota |
| `/ejecutor/muni`, `/ejecutor/ong` | Institución | Partidas, nueva solicitud con factura hasheada, ejecutar pagos |
| `/proveedor` | Proveedores | Pagos recibidos y su comprobante |

| Archivo | Qué hace |
|---|---|
| `src/lib/chain.ts` | Lee presupuestos, gastos, actores, saldos y eventos; `invoke()` firma y envía |
| `src/lib/risk.ts` | Reglas base de riesgo, o el motor de IA si `RISK_ENGINE_URL` existe |
| `src/app/actions.ts` | Server actions: solicitar, revisar y ejecutar |
| `src/components/ui.tsx` | Componentes de interfaz (provisionales, Oscar los rediseña) |
| `src/components/action-forms.tsx` | Formularios con `useActionState` |

Antes de escribir código de Next, leé [AGENTS.md](AGENTS.md): esta versión cambia APIs.
