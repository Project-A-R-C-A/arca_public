# Aerarium: la idea

## En una frase

Aerarium es una plataforma para manejar **dinero de otros con reglas que se cumplen solas**. Cada colón que se asigna queda atado a un propósito, una partida, un plazo y una lista de proveedores autorizados. El pago solo sale si se cumplen las reglas, una IA marca lo que conviene revisar y cualquier persona puede verificar el recorrido en Stellar.

## El problema (no es solo de la Contraloría)

Siempre que una organización entrega dinero a otra para que lo gaste en algo específico, pasa lo mismo:

1. **Quien da el dinero pierde la vista** apenas sale. Se entera de cómo se gastó meses después, por medio de una liquidación en PDF o Excel.
2. **El control llega tarde.** Las auditorías revisan muestras y encuentran los problemas cuando el dinero ya se pagó.
3. **Los datos están dispersos.** Cada institución usa su propio sistema y su propio formato. No hay forma de seguir un pago de punta a punta: presupuesto → partida → factura → proveedor.
4. **La transparencia es agregada.** La ciudadanía ve grandes totales por clasificador del gasto, no a quién se le pagó ni por qué.

La Contraloría General de la República es el caso más visible: aprueba cerca del 61 % del presupuesto del sector público costarricense y lo fiscaliza después de que se ejecuta. Pero el mismo problema lo tienen todos los que **entregan fondos con condiciones**.

## La solución

Un protocolo de **presupuestos programables** sobre Stellar, con cuatro piezas:

| Pilar | Qué hace | Dónde vive |
|---|---|---|
| **Presupuestos programables** | El presupuesto se divide en partidas con monto, vencimiento e institución responsable. Las unidades presupuestarias no se pueden transferir ni vender. | Contrato Soroban |
| **Control preventivo** | Antes de pagar valida saldo de la partida, proveedor autorizado, vigencia, factura no repetida y firma de la institución. Si algo falla, el pago no sale. | Contrato Soroban |
| **Fiscalización con IA** | Asigna un puntaje de riesgo a cada solicitud (sobreprecio, fraccionamiento, concentración de proveedores, facturas parecidas). Un riesgo alto exige que una persona justifique la aprobación, y esa justificación queda registrada. | Motor de riesgo + contrato |
| **Transparencia verificable** | Cada paso es un evento en Stellar. Un explorador público reconstruye la línea de tiempo de cada presupuesto y enlaza cada pago a su transacción. | Indexador + web |

**Lo que no es:** no es una criptomoneda ni una herramienta interna de la Contraloría. Es infraestructura que cualquier organización que entrega o recibe fondos condicionados puede usar.

## Clientes: quién tiene el problema y quién paga

| Segmento | Su dolor | Qué usa de Aerarium | ¿Paga? |
|---|---|---|---|
| **Cooperación internacional y multilaterales** (BID, Unión Europea, GIZ, embajadas, fondos climáticos) | Donan millones y reciben informes de ejecución tarde y poco verificables. El riesgo reputacional es alto. | Fondos atados a partidas, pagos directos a proveedores, reporte en tiempo real | **Sí: cliente comprador inicial** |
| **Fundaciones, ONG y RSE corporativa** | Tienen que demostrar a sus donantes que el dinero se usó como se prometió. | Lo mismo, a menor escala; certificado verificable de ejecución | Sí (SaaS) |
| **Gobiernos locales** (municipalidades, concejos de distrito, asociaciones de desarrollo) | Reciben transferencias con fines específicos (por ejemplo la Ley 8114 para caminos) y las liquidan a mano. | Ejecución con validación incorporada, menos trabajo de liquidación | Sí, por licencia o por medio del ente que les transfiere |
| **Entes rectores y financiadores públicos** (Hacienda, DINADECO, IMAS, fideicomisos públicos) | Transfieren a cientos de entidades y no ven el gasto final. | Panel de supervisión de todas sus transferencias | Sí, por contrato institucional |
| **Órganos de control** (Contraloría, auditorías internas) | Fiscalizan después del hecho y por muestreo. | Alertas preventivas, trazabilidad completa, menos reconstrucción manual | Valida el modelo y abre puertas. No es el primer comprador. |
| **Proveedores** | Pagos lentos y poco previsibles. | Ven el estado de su pago y reciben un comprobante verificable | Usuario |
| **Ciudadanía, periodistas y academia** | No pueden seguir el dinero público. | Explorador público y datos abiertos | Usuario, gratis |

**Por dónde entrar:** fondos de cooperación y de ONG que se ejecutan por medio de gobiernos locales. Tienen alguien que paga, ciclos de decisión cortos y no necesitan cambiar leyes. La validación de la Contraloría funciona como respaldo técnico y como camino al sector público después.

## Modelo de negocio (borrador para Josué Valles)

- **SaaS por organización financiadora**, cobrado por fondo o programa activo.
- **Comisión pequeña por pago ejecutado**, que cubre infraestructura e indexación.
- **Implementación e integración** con SICOP, ERP o bancos para clientes institucionales.
- El explorador público es gratis siempre; es la vitrina del producto.

## Por qué Stellar

- Pagos baratos y rápidos con activos regulados (stablecoins o un colón tokenizado por una entidad autorizada) y salida a moneda local por anchors (SEP-24/31). Eso es justo la "dirección de cambio" que proponía la tesis.
- Soroban permite que las reglas presupuestarias sean código verificable, no una política interna.
- Todo es público y auditable sin montar una red privada. La tesis original proponía Quorum, que exige operar nodos y no ofrece transparencia ciudadana de entrada.

## Base académica

La idea parte de la tesis *"Propuesta de un mecanismo de gestión de pagos públicos mediante cadena de bloques"* (Juan Alejandro Herrera López, Universidad de Salamanca, 2020). Tomamos de ella:

- el token presupuestario con caducidad y circulación restringida;
- la contabilidad de triple entrada;
- la separación entre datos públicos en la cadena y datos personales fuera de ella;
- el enfoque por fases, empezando por compras públicas.
