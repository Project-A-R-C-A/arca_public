# MVP para la Pura Vida Hackathon

**Entrega: martes 8 dic, 11:59 p. m.** Hay que presentar el producto funcionando en Stellar, el pitch con demo y el borrador del scope of work para Instawards.

El objetivo de la demo es mostrar **un ciclo completo** sobre Stellar Testnet, incluido un pago que el contrato rechaza, para que se vea por qué hace falta blockchain y por qué hace falta IA.

## Historia de la demo (3 minutos)

1. **Autoridad presupuestaria** crea "Infraestructura vial 2026" por ₡100M con dos partidas, y el órgano fiscalizador lo aprueba. En paralelo, un **fondo de cooperación** le asigna ₡40M a una **ONG**: es el mismo protocolo para otro cliente.
2. **Municipalidad** solicita un pago a un proveedor y adjunta la factura (se guarda su hash SHA-256).
3. **Riesgo**: bajo. El fiscalizador aprueba con un clic.
4. **Pago**: el contrato transfiere ₡25M en un colón de prueba al proveedor. Se muestra la transacción en stellar.expert.
5. **Intentos que fallan**: la misma factura otra vez → rechazada; ₡30M en una partida de ₡20M → rechazado; un proveedor no registrado → rechazado.
6. **Riesgo alto**: ₡15M, cuando el histórico es de ₡4,5M (+233 %) → 94/100. Aprobarlo exige una justificación escrita, que queda en la cadena. El fiscalizador lo rechaza.
7. **Explorador público**: cualquier persona ve la línea de tiempo del presupuesto y lo que queda disponible.

## Capas y alcance

| Capa | En el MVP | Responsable | Estado |
|---|---|---|---|
| **Contrato Soroban** (`contracts/aerarium`) | Identidad y roles, presupuestos con partidas, modificaciones, cierre con quema, solicitud → revisión → pago con un activo de Stellar, eventos | Josué Valles | ✅ Escrito, 15 tests pasan |
| **Despliegue Testnet** | Colón de prueba (SAC), contrato, cuentas demo y datos (`scripts/deploy-testnet.sh`) | Josué Valles | ✅ [Contrato en Testnet](https://stellar.expert/explorer/testnet/contract/CB432CI5ABU5UVGJOBK5LG4XUSIITFV4WFOC4NUX7Z6YZINHAJZVD66U) |
| **Riesgo** | Reglas base en TypeScript dentro de la web (ya funcionan). Motor de IA opcional por `RISK_ENGINE_URL` | Oscar Wu | Reglas ✅, IA pendiente |
| **Web** (`apps/web`) | Fiscalizador (gastos, presupuestos, actores), Financiador, Ejecutor (muni y ONG), Proveedor y Explorador público. Cada función del contrato tiene su pantalla. Firma el servidor con cuentas de Testnet | Oscar (diseño) + Josué Valles | ✅ Funciona, falta diseño y wallet |
| **Eventos e indexador** | La web lee los eventos por RPC y los copia a Postgres con vistas SQL para reportes y para la IA. Sin base, sigue leyendo del RPC | Josué Valles | ✅ |
| **Landing y marca** | Una página: problema, solución, clientes y enlace a la demo | Oscar | Pendiente |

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
