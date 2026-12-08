# MVP para la Pura Vida Hackathon

**Entrega: martes 8 dic, 11:59 p. m.** Hay que presentar el producto funcionando en Stellar, el pitch con demo y el borrador del scope of work para Instawards.

La demo muestra **una sola funcionalidad**: cómo la blockchain resuelve el problema principal. Hoy el dinero público o condicionado se controla **después** de gastarlo (la liquidación llega meses tarde). Con Arca, las reglas del fondo viven en un contrato de Stellar y el control pasa a ser **antes**: si un pago rompe una regla, la transacción no existe.

Las páginas por rol (financiador, fiscalizador, institución, proveedor), la revisión con IA, la retención por acta, los reportes y la verificación de facturas siguen en el código, pero salen del menú: son los siguientes sprints.

## Historia de la demo (3 minutos), todo en `/demo`

La portada `/` es la landing; sus botones "Entrar a la demo" y el menú de la app ("Probar un pago") llevan a `/demo`.

1. **El problema** (30 s): el control llega después. El desvío se descubre en la liquidación, cuando el dinero ya no está.
2. **Las reglas del fondo** (30 s): "Infraestructura vial 2026", ₡100M, dos partidas con su saldo, proveedores autorizados y fecha de vencimiento, leídos en vivo del contrato. Enlace al contrato en stellar.expert.
3. **Intento de pago** (90 s), cada intento va de verdad al contrato en Testnet:
   - Proveedor no autorizado → rechazado por el contrato.
   - Más que el saldo de la partida → rechazado.
   - Una partida que el presupuesto no tiene → rechazado.
   - Una factura ya cobrada → rechazada.
   - Pago correcto → tres transacciones (validación, autorización, pago) y el dinero llega **directo al proveedor**, sin pasar por la cuenta de la institución.
4. **La prueba es pública** (30 s): la lista de pagos con su transacción. Cualquiera la verifica sin pedirle nada a la institución. "Seguir el dinero" abre el explorador.

**Contra lo que hay:** otras propuestas registran evidencia en blockchain para auditar después. Arca impide el pago antes y lo hace directo al proveedor, y ya funciona en Testnet.

## Capas y alcance

| Capa | En el MVP | Responsable | Estado |
|---|---|---|---|
| **Contrato Soroban** (`contracts/aerarium`) | Identidad y roles, presupuestos con partidas, modificaciones, cierre con quema, cancelación de gastos, traspaso de admin, TTL, solicitud → revisión → pago con un activo de Stellar, eventos | Josué Valles | ✅ Escrito, 34 tests pasan |
| **Despliegue Testnet** | Colón de prueba (SAC), contrato, cuentas demo y datos (`scripts/deploy-testnet.sh`) | Josué Valles | ✅ [Contrato en Testnet](https://stellar.expert/explorer/testnet/contract/CBG2TVSVPHTXSNJBLNPVZFEBBDHBDXKLKTGJMVHQKIT5ZXWCSJZ2VDGR) |
| **Riesgo** | Reglas base en TypeScript dentro de la web + servicio de referencia `services/risk-engine/server.mjs` (`POST /score`) con tests | Oscar Wu | ✅ Reglas y servicio HTTP |
| **Web** (`apps/web`) | Fiscalizador (gastos, presupuestos, actores), Financiador, Ejecutor (muni y ONG), Proveedor, Explorador público, Auth.js (`/login`, `/signup`) e i18n ES/EN. Firma el servidor con cuentas de Testnet tras validar sesión | Oscar Wu (diseño) + Josué Valles | ✅ Funciona con Auth.js, falta Freighter |
| **Eventos e indexador** | La web lee los eventos por RPC y los copia a Postgres con vistas SQL para reportes y para la IA. Sin base, sigue leyendo del RPC | Josué Valles | ✅ |
| **Landing y marca** | Portada con video demo de 30s, flujo de pago, problema, solución, clientes y enlace a la demo | Oscar Wu | ✅ Publicada |

## Decisiones para llegar a tiempo

- **Un solo contrato** en lugar de cuatro. Identidad, presupuesto, unidades y gastos están en módulos del mismo contrato. Separarlos en varios contratos queda como entregable del Instaward.
- **Las unidades presupuestarias son saldos internos sin función de transferencia.** No hace falta un token SEP-41 propio para mostrar que no circulan. El dinero sí es un activo real de Stellar (SAC), en un colón de prueba.
- **Sin backend aparte en la hackathon.** La cadena es la fuente de verdad: la web lee el contrato por RPC y escribe con server actions. Postgres solo guarda una copia de los eventos (el RPC los borra a los 7 días) y es opcional. Los PDF de facturas solo se hashean en el navegador y no se suben.
- **Firma el servidor** con cuentas de Testnet para que la demo no dependa de una extensión. La wallet (Stellar Wallets Kit) se agrega si da tiempo; si no, va al sprint.
- **La IA da un puntaje, no decide.** El contrato hace cumplir las reglas obligatorias; la IA solo señala qué conviene revisar y la decisión la toma una persona.

## Fuera de alcance (va al roadmap)

Dinero real o mainnet, SINPE y bancos, firma digital nacional, integración en vivo con SICOP, salarios y transferencias sociales, y la expansión a otros países.

## Validaciones del contrato (todas tienen test)

| Caso | Error |
|---|---|
| Presupuesto insuficiente en la partida (se descuenta lo ya reservado) | `InsufficientBudget` |
| Partida inexistente | `LineNotFound` |
| Proveedor no registrado o inhabilitado | `ActorNotFound` / `ActorInactive` |
| Presupuesto vencido | `BudgetExpired` |
| Presupuesto sin aprobar | `BudgetNotApproved` |
| Factura ya utilizada | `InvoiceAlreadyUsed` |
| Institución que no es dueña del presupuesto o actor con rol equivocado | `NotAuthorized` / `WrongRole` |
| Riesgo alto aprobado sin justificación | `JustificationRequired` |
| Mover dinero entre partidas sin la Contraloría | Requiere la firma del admin |
| Partidas que suman más que el total | `AllocationExceedsTotal` |
