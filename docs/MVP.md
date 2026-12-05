# MVP para la Pura Vida Hackathon

**Entrega: martes 8 dic, 11:59 p. m.** Hay que presentar el producto funcionando en Stellar, el pitch con demo y el borrador del scope of work para Instawards.

El objetivo de la demo es mostrar **un ciclo completo** sobre Stellar Testnet, incluido un pago que el contrato rechaza, para que se vea por qué hace falta blockchain y por qué hace falta IA.

## Historia de la demo (3 minutos)

1. **Autoridad presupuestaria** crea "Infraestructura vial 2026" por ₡100M con dos partidas, y la Contraloría lo aprueba.
2. **Municipalidad** solicita ₡25M para Constructora A y adjunta la factura (se guarda su hash SHA-256).
3. **Motor de riesgo**: riesgo bajo (12/100). La Contraloría aprueba con un clic.
4. **Pago**: el contrato transfiere ₡25M en un colón de prueba al proveedor. Se muestra la transacción en stellar.expert.
5. **Intentos que fallan**: la misma factura otra vez → rechazada; ₡30M en una partida de ₡20M → rechazado; un proveedor no registrado → rechazado.
6. **Riesgo alto**: ₡15M, cuando el histórico es de ₡4,5M (+233 %) → 94/100. Aprobarlo exige una justificación escrita, que queda en la cadena. La Contraloría lo rechaza.
7. **Explorador público**: cualquier persona ve la línea de tiempo del presupuesto y lo que queda disponible.

## Capas y alcance

| Capa | En el MVP | Responsable | Estado |
|---|---|---|---|
| **Contrato Soroban** (`contracts/aerarium`) | Identidad y roles, presupuestos con partidas, modificaciones, cierre con quema, solicitud → revisión → pago con un activo de Stellar, eventos | Josué Valles | ✅ Escrito, 15 tests pasan |
| **Despliegue Testnet** | Colón de prueba (SAC), contrato, cuentas demo y script de semilla | Josué Valles | Pendiente |
| **Motor de riesgo** (`services/risk-engine`) | `POST /score` → puntaje 0–100, señales y explicación generada por un LLM. Reglas estadísticas sobre datos de SICOP | Oscar Wu | Pendiente |
| **Web** (`apps/web`) | 4 vistas: Contraloría, Institución, Proveedor (pequeña) y Explorador público. Wallet Freighter | Oscar (+ Josué Valles en integración) | Pendiente |
| **Indexador** | Lee los eventos del contrato por RPC (`getEvents`) y los expone a la web | Josué Valles | Pendiente |
| **Landing y marca** | Una página: problema, solución, clientes y enlace a la demo | Oscar | Pendiente |

## Decisiones para llegar a tiempo

- **Un solo contrato** en lugar de cuatro. Identidad, presupuesto, unidades y gastos están en módulos del mismo contrato. Separarlos en varios contratos queda como entregable del Instaward.
- **Las unidades presupuestarias son saldos internos sin función de transferencia.** No hace falta un token SEP-41 propio para mostrar que no circulan. El dinero sí es un activo real de Stellar (SAC), en un colón de prueba.
- **Sin NestJS ni Supabase en la hackathon.** Usamos route handlers de Next.js y el indexador lee eventos directo. Los PDF de facturas solo se hashean en el navegador y no se suben.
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
