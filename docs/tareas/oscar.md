# Tareas de Oscar Wu: diseño, full stack e inteligencia artificial

> Para tu IA: leé [AGENTS.md](../../AGENTS.md) (sobre todo la parte de Next.js 16.5), `apps/web/src/components/ui.tsx`, [services/risk-engine/README.md](../../services/risk-engine/README.md) y `apps/web/src/lib/risk.ts`.

**Tu trabajo en una frase:** que la demo se vea como un producto, no como un prototipo, que las firmas salgan de una wallet real, y que el puntaje de riesgo sea creíble y el scope of work diga con claridad qué hará la IA en el sprint.

> **Prioridad 1:** el diseño de la portada y del explorador según [oscar-frontend.md](oscar-frontend.md). La demo ahora es una sola pantalla; las demás rutas quedan para el sprint.

## Lo que ya existe

`apps/web` funciona de punta a punta contra Testnet:

| Ruta | Quién | Qué hace |
|---|---|---|
| `/` | Todos | **La demo**: reglas del fondo, cinco intentos de pago y los pagos públicos |
| `/explorar` | Ciudadanía | Presupuestos y todas las solicitudes |
| `/explorar/[id]` | Ciudadanía | Partidas, línea de tiempo con enlaces a cada transacción |
| `/fiscalizador` | Órgano fiscalizador | Pendientes con puntaje de riesgo; aprobar o rechazar |
| `/ejecutor/muni` y `/ejecutor/ong` | Institución | Partidas, nueva solicitud con factura hasheada, ejecutar pagos aprobados |
| `/proveedor` | Proveedores | Pagos recibidos y su comprobante |

El diseño es **provisional**: Tailwind con 6 colores en `src/app/globals.css` (`@theme`) y componentes simples en `src/components/ui.tsx`. Hoy **firma el servidor** con llaves de Testnet de `.env.local`, sin wallet.

La web ya calcula un puntaje con **reglas base en TypeScript** (`apps/web/src/lib/risk.ts`):

| Señal | Regla | Peso |
|---|---|---|
| Sobreprecio | Monto > 140 % de una referencia fija por partida | hasta 60 |
| Fraccionamiento | Compras al mismo proveedor y partida en 60 días que suman ≥ ₡15M | 20 |
| Concentración de proveedor | El proveedor se lleva ≥ 35 % del gasto de la institución | hasta 25 |
| Objeto similar | Descripción casi igual a otra compra del mismo proveedor | 15 |
| Proveedor nuevo | Primera compra con la institución | 8 |

Puntaje = 5 + suma de pesos (máx. 100). Funciona, pero las referencias son inventadas y no hay ningún modelo. Ahí entrás vos.

## Tareas

### Diseño y full stack

- [ ] **Identidad:** nombre definitivo: **Arca** ✅. Faltan logo y paleta. Cambiá los colores en `@theme` de `globals.css` y todo se actualiza.
- [ ] **Diseño de la demo** según [oscar-frontend.md](oscar-frontend.md): primero tipografía y color, después `/` y después `/explorar`.
- [ ] **Stellar Wallets Kit** (`@creit.tech/stellar-wallets-kit`) en `/fiscalizador`:
  1. botón "Conectar wallet" (Freighter, xBull, Albedo…);
  2. el servidor arma y simula la transacción y le devuelve el XDR al navegador;
  3. la wallet firma;
  4. el servidor la envía.

  Josué Valles te pasa la llave de la cuenta del fiscalizador para importarla en Freighter (Testnet). Lo hacemos en pareja: es el cambio más delicado. Si no llega para el lunes, queda para el sprint y la demo sigue firmando desde el servidor.
- [ ] **Capturas** para el pitch deck (para Josué Valles), el domingo.
- [ ] **Deploy** en Vercel junto con Josué Valles.

### Inteligencia artificial (hasta el lunes)

- [ ] **Análisis de integración (sábado), para el scope of work.** Para cada paso del flujo (solicitud, revisión, pago, cierre, explorador): qué IA aplica, con qué datos y cómo se mide si funciona. Escribilo en `docs/IA.md` y abrí un PR. Ideas:
  - sobreprecio frente a compras comparables de SICOP;
  - fraccionamiento para no pasar umbrales de contratación;
  - concentración de proveedores;
  - facturas casi duplicadas;
  - picos de gasto en años preelectorales (patrón de la tesis);
  - leer la factura PDF con un LLM y compararla con la solicitud;
  - asistente para la ciudadanía ("¿cuánto se le pagó a X?").
- [ ] **Referencias reales:** reemplazá los montos de `REFERENCE` en `risk.ts` por medianas reales de SICOP o de datos abiertos de compras para esas 4 partidas. Anotá la fuente.
- [ ] **Explicación con LLM (opcional, si da tiempo):** que la explicación del fiscalizador la redacte un LLM a partir de las señales. Puede ser un route handler en la web o el servicio de abajo.

### Servicio `services/risk-engine` (si da tiempo; si no, va al sprint)

- [ ] Servicio con `POST /score` que cumpla el contrato del [README](../../services/risk-engine/README.md). Stack libre (Python + FastAPI está bien).
- [ ] Con `RISK_ENGINE_URL` en `.env.local`, la web lo usa solo y las reglas quedan de respaldo. En la pantalla del fiscalizador se ve "Fuente: motor de IA".

## Casos de la demo

Hoy en Testnet hay: #1 riesgo 12 (pagado), #3 riesgo 41 (pagado con nota), #4 riesgo 94 (rechazado), #7 pendiente. El motor tiene que dar valores parecidos en esos casos para que la historia no cambie.

## Entregás

Un PR con `docs/IA.md` (sábado) y, si llegás, otro con las referencias reales o el servicio. Los cambios de interfaz van en un PR por pantalla o por cambio grande, con captura de antes y después.

## Reglas rápidas

- Todo lo que lee la cadena va dentro de `<Suspense>`.
- Los formularios usan server actions (`src/app/actions.ts`) con `useActionState`.
- Probá en móvil: a los grids les ponemos `grid-cols-1` para que no se desborden.
