# Web (Oscar)

Next.js + TypeScript + Tailwind + shadcn/ui, con la wallet Freighter.

Vistas:

| Ruta | Usuario | Contenido |
|---|---|---|
| `/` | Todos | Landing |
| `/contraloria` | Fiscalizador | Solicitudes pendientes con su puntaje de riesgo, aprobar o rechazar con nota, alertas |
| `/institucion` | Ejecutor | Partidas con saldo, nueva solicitud (factura hasheada en el navegador), ejecutar pago |
| `/proveedor` | Proveedor | Pagos pendientes y ejecutados, con su enlace a stellar.expert |
| `/explorar` | Ciudadanía | Búsqueda por institución o proveedor, línea de tiempo del presupuesto |

La conexión con el contrato usa los bindings TypeScript que genera Josué Valles con `stellar contract bindings typescript`. Ver [docs/EQUIPO.md](../../docs/EQUIPO.md#oscar-diseño-y-full-stack).
