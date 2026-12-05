# Aerarium · web

Next.js 16.5 + Tailwind 4 + `@stellar/stellar-sdk`. Lee el contrato en Stellar Testnet y escribe en él con server actions.

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm build
pnpm db:migrate   # aplica db/schema.sql si hay DATABASE_URL
```

Necesita `.env.local` (lo genera `scripts/deploy-testnet.sh` o te lo pasa Josué Valles). Detalle en [docs/INFRAESTRUCTURA.md](../../docs/INFRAESTRUCTURA.md).

El menú muestra solo la demo (`/`) y el explorador. Las demás rutas siguen funcionando por URL y entran en los siguientes sprints.

| Ruta | Quién | Qué hace |
|---|---|---|
| `/` | Todos | **La demo**: reglas del fondo, intentos de pago que el contrato acepta o rechaza, y los pagos públicos |
| `/explorar`, `/explorar/[id]` | Ciudadanía | Presupuestos, solicitudes y línea de tiempo con cada transacción |
| `/vision` | Todos | Landing anterior: flujo completo y tipos de clientes |
| `/reportes` | Financiador, contraloría | Totales por partida, proveedor y mes; búsqueda "¿quién le pagó a…?"; CSV en `/api/reportes/csv` |
| `/verificar` | Ciudadanía | Sube una factura o acta y la compara (SHA-256) con el contrato |
| `/fiscalizador` | Órgano fiscalizador | Pendientes con puntaje de riesgo; aprobar o rechazar con nota |
| `/fiscalizador/presupuestos` | Órgano fiscalizador | Aprobar borradores, modificar partidas, cerrar presupuestos |
| `/fiscalizador/actores` | Órgano fiscalizador | Registrar e inhabilitar instituciones, financiadores y proveedores |
| `/financiador/autoridad`, `/financiador/cooperacion` | Financiador | Crear presupuestos con partidas y depositar en la tesorería |
| `/ejecutor/muni`, `/ejecutor/ong` | Institución | Partidas, nueva solicitud con factura hasheada, ejecutar pagos, firmar el acta que libera la retención |
| `/proveedor` | Proveedores | Pagos recibidos y su comprobante |
| `/api/indexer` | Cron | Copia los eventos nuevos a Postgres |

| Archivo | Qué hace |
|---|---|
| `src/lib/chain.ts` | Lee presupuestos, gastos, actores, saldos y eventos; `invoke()` firma y envía |
| `src/lib/risk.ts` | Reglas base de riesgo, o el motor de IA si `RISK_ENGINE_URL` existe |
| `src/lib/events.ts`, `src/lib/indexer.ts`, `src/lib/db.ts` | Eventos del RPC y su copia en Postgres |
| `src/app/actions.ts` | Server actions de todas las funciones del contrato |
| `src/components/admin-forms.tsx` | Formularios del fiscalizador y del financiador |
| `src/components/ui.tsx` | Componentes de interfaz (provisionales, Oscar los rediseña) |
| `src/components/action-forms.tsx` | Formularios con `useActionState` |

Antes de escribir código de Next, leé [AGENTS.md](AGENTS.md): esta versión cambia APIs.
