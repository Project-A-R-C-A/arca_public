# Tareas de Oscar Wu: inteligencia artificial

> Para tu IA: leé [AGENTS.md](../../AGENTS.md), [services/risk-engine/README.md](../../services/risk-engine/README.md) y `apps/web/src/lib/risk.ts`.

**Tu trabajo en una frase:** que el puntaje de riesgo sea creíble en la demo y que el scope of work diga con claridad qué hará la IA en el sprint.

## Lo que ya existe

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

### Para la hackathon (hasta el lunes)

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

Un PR con `docs/IA.md` (sábado) y, si llegás, otro con las referencias reales o el servicio.
