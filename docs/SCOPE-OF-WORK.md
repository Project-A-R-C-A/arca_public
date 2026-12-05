# Scope of work: Instaward (borrador)

> Borrador con la estructura del formulario de pre-inscripción de BAF. Lo mantiene **Josué Valles**. Los montos y las fechas son propuestas para discutir en equipo.

## 01 · El proyecto

- **Nombre:** Aerarium (provisional)
- **País o capítulo:** Costa Rica
- **¿Qué están construyendo?** Una plataforma de presupuestos programables sobre Stellar: el dinero de un fondo público o de cooperación solo puede pagarse a proveedores autorizados, contra la partida correcta y dentro del plazo. Un motor de IA marca los gastos de riesgo antes de aprobarlos y cualquier persona puede verificar cada pago en la cadena.
- **Repo:** https://github.com/Project-A-R-C-A/arca_public

## 02 · El equipo

| Persona | Rol |
|---|---|
| Josué Valles | Producto, negocio y desarrollo técnico: blockchain, validación, mercado, scope of work, pitch |
| Oscar Wu | Desarrollo: IA y backend |
| Oscar | Producto y diseño: full stack e interfaces |

## 03 · Elegibilidad (por confirmar)

- Participación en el capítulo de Stellar Costa Rica: **pendiente, hay que contactar al Chapter Lead.**
- ¿Construyen sobre Stellar? **Sí.** Contrato Soroban con 15 tests, [desplegado en Testnet](https://stellar.expert/explorer/testnet/contract/CDENXPP5WGQUJ5FMIVQG5DBMFIXLFSKF2QYNAWEBY2B7TZM5BRETC254) con una web que solicita, revisa y paga.
- Etapa: **idea o prototipo**, que pasa a **MVP con usuarios de prueba** con el sprint.
- Evidencia de usuarios: validación con la Contraloría General de la República (pendiente documentar) y conversaciones con cooperación y municipalidades (pendiente).
- Instawards previos: **ninguno** (confirmar que nadie del equipo tiene uno activo ni otro proyecto SCF en ejecución).
- Dedicación al sprint de 30 días: **sí.**

## 04 · La propuesta

**Monto solicitado:** USD 5.000 · **Inicio sugerido:** enero 2027 · **Duración:** 30 días

### Problema y objetivo

Quien entrega fondos con condiciones, sea un financiador público, la cooperación internacional o una fundación, pierde la trazabilidad apenas transfiere el dinero. Los controles llegan meses después y por muestreo. En 30 días queremos pasar del prototipo de la hackathon a un **piloto en Testnet con una entidad real** (una municipalidad o una ONG con un fondo de cooperación), donde su flujo de compras pase por el contrato y el financiador lo supervise en tiempo real.

### Entregable 1: protocolo en Testnet listo para pilotos (USD 1.700)

- **Qué:** contratos separados (Registro de identidad, Presupuesto, Gastos) con auditoría interna de seguridad. Pagos con un activo de Stellar por medio del SAC, multi-firma para aprobaciones y SDK en TypeScript publicado.
- **Evidencia:** repo público con más del 90 % de cobertura de tests, IDs de los contratos en Testnet y transacciones de ejemplo en stellar.expert.

### Entregable 2: plataforma web para financiador, ejecutor y ciudadanía (USD 1.500)

- **Qué:** web en producción con Freighter, el indexador de eventos y el explorador público con búsqueda por institución o proveedor y la línea de tiempo de cada fondo.
- **Evidencia:** URL pública y video del flujo completo.

### Entregable 3: motor de riesgo con IA y piloto (USD 1.800 = 1.100 IA + 700 piloto)

- **Qué:** servicio de puntaje de riesgo entrenado con datos abiertos de SICOP (sobreprecio, fraccionamiento, concentración, facturas duplicadas), con explicación en lenguaje natural e integrado en la revisión. Piloto con una entidad que ejecute al menos 10 gastos reales simulados en Testnet.
- **Evidencia:** informe del piloto, métricas del modelo y carta o testimonio de la entidad piloto.

### Presupuesto

Cálculo: **188 horas a USD 25 = USD 4.700**, más **USD 300 de infraestructura** (hosting, RPC, API de LLM y dominio) = **USD 5.000**.

| Persona | Horas | USD |
|---|---|---|
| Oscar (web y diseño) | 50 | 1.250 |
| Oscar Wu (IA) | 48 | 1.200 |
| Josué Valles (contratos, integración, piloto y producto) | 90 | 2.250 |
| Infraestructura | — | 300 |
| **Total** | **188** | **5.000** |

Por entregable: E1 1.700 · E2 1.500 · E3 1.800 (IA 1.100 + piloto 700, que incluye la infraestructura).

Por semana, para poder dividirlo en pagos: S1 1.300 · S2 1.400 · S3 1.300 · S4 1.000.

> Si BAF prefiere un monto menor para el primer Instaward, el corte natural es E1 + E2 (USD 3.200), y dejar E3 para el follow-on.

### Fuera de alcance

Mainnet o dinero real, integración con bancos o SINPE, firma digital nacional, integración en vivo con SICOP, salarios y transferencias sociales.

### Plan semanal

| Semana | Trabajo | USD |
|---|---|---|
| 1 | Separar los contratos y agregar multi-firma, SDK TypeScript, acuerdo de piloto firmado | 1.300 |
| 2 | Indexador y web de producción con wallet, entrenamiento del modelo de riesgo con datos de SICOP | 1.400 |
| 3 | Integrar la IA en la revisión, onboarding de la entidad piloto, carga de su presupuesto | 1.300 |
| 4 | Ejecución del piloto, informe, documentación y demo pública | 1.000 |

### Qué sigue

- Aplicar a un Instaward follow-on (integración con un anchor para salida a colones).
- Aplicar a un SCF Build Award.

### Aportes al capítulo

Taller abierto: "Presupuestos programables con Soroban", y publicar el contrato como plantilla reutilizable para otros builders.
