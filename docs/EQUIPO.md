# Reparto del trabajo (4 al 8 de diciembre)

Hay dos frentes en paralelo:

- **MVP**: Josué Valles, Oscar Wu y Oscar.
- **Aplicación a Instawards y pitch**: Josué Valles.

## Josué Valles: producto y aplicación

Es dueño de todo lo que se entrega aparte del código.

- [ ] **Scope of work**: completar [`SCOPE-OF-WORK.md`](SCOPE-OF-WORK.md) con los campos del formulario de BAF y llevarlo a la plantilla oficial.
- [ ] **Revisión con Stellar Raven** antes de entregar, como pide la hackathon.
- [ ] **Backlog del producto**: roadmap después del sprint (fases de la tesis: compras → descentralizadas → salarios → transferencias) y los segmentos de clientes de [`IDEA.md`](IDEA.md).
- [ ] **Validación con clientes**: reunión con la Contraloría (contacto que ya tenemos) y al menos **1 conversación con cooperación u ONG** y **1 con una municipalidad**. Instawards pregunta si hay evidencia de usuarios, y una cita o una carta de interés pesa mucho.
- [ ] **Modelo de negocio y mercado**: tamaño (presupuesto de transferencias y fondos de cooperación en Costa Rica y la región), precios y competencia.
- [ ] **Pitch deck y guion del video**: problema → solución → demo → clientes → equipo → qué haremos con el Instaward.
- [ ] **Elegibilidad** (urgente, hoy):
  - Confirmar con los organizadores la zona horaria del cierre y el canal de entrega.
  - Contactar al Chapter Lead de Stellar Costa Rica: Instawards exige **participación activa en un capítulo de embajadores**.
  - Confirmar que nadie del equipo tiene un Instaward activo ni otro proyecto financiado por SCF en ejecución.
  - Confirmar que todo el equipo es costarricense.

## Oscar Wu: inteligencia artificial

**Pregunta que tiene que responder:** ¿qué partes del flujo mejora la IA, con qué datos, y cuáles caben en un sprint de 30 días? La respuesta va a la sección de IA del scope of work.

- [ ] **Análisis de integración** (para el sábado): para cada paso del flujo (solicitud, revisión, pago, cierre, explorador), anotar qué IA aplica, con qué datos y cómo se mide si funciona. Ideas iniciales:
  - sobreprecio frente al histórico de compras comparables;
  - fraccionamiento (varias compras pequeñas al mismo proveedor que juntas pasan un umbral);
  - concentración de proveedores por institución;
  - facturas casi duplicadas;
  - picos de gasto en años preelectorales (el patrón cuatrianual que encontró la tesis);
  - lectura de la factura PDF con un LLM y comparación contra la solicitud;
  - asistente en lenguaje natural para la ciudadanía ("¿cuánto se le ha pagado a X?").
- [ ] **Datos**: conseguir el dataset abierto de SICOP o los datos abiertos de compras públicas y preparar un histórico de ejemplo para la demo.
- [ ] **Servicio `services/risk-engine`** (contrato de API en su README): `POST /score` con reglas más Isolation Forest, y una explicación en español generada por un LLM.
- [ ] Preparar los 3 casos de la demo: riesgo bajo (12), medio (56) y alto (94).

## Oscar: diseño y full stack

- [ ] **Identidad**: nombre definitivo (hoy usamos Aerarium como nombre provisional), logo y paleta.
- [ ] **Landing**: problema, solución, para quién es y enlace a la demo.
- [ ] **Web app** `apps/web` (Next.js + Tailwind + shadcn/ui), con 4 vistas:
  - **Contraloría**: solicitudes pendientes con su puntaje de riesgo, aprobar o rechazar con nota, alertas.
  - **Institución**: presupuesto y partidas con saldo, nueva solicitud con la factura hasheada en el navegador, ejecutar el pago.
  - **Proveedor** (pequeña): pagos pendientes y pagados con su enlace a la transacción.
  - **Explorador público**: buscar por institución o proveedor y ver la línea de tiempo del presupuesto.
- [ ] Conexión con Freighter: la integración con el contrato la hacemos en pareja con Josué Valles.

## Calendario

| Día | Hito |
|---|---|
| **Jue 4** | Repo listo, contrato con tests ✅, reparto de tareas, elegibilidad confirmada |
| **Vie 5** | Contrato en Testnet, wireframes, análisis de IA, primer borrador del scope of work |
| **Sáb 6** | Web conectada al contrato, motor de riesgo respondiendo, landing |
| **Dom 7** | Integración completa, datos de demo, pitch deck, revisión con Stellar Raven |
| **Lun 8** | Ensayo, grabación del video de respaldo, entrega antes de las 11:59 p. m. |
