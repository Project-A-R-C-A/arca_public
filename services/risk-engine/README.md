# Motor de riesgo (Oscar Wu)

Servicio que asigna un puntaje de riesgo a cada solicitud de gasto antes de que el órgano fiscalizador la revise. **No decide**: el contrato aplica las reglas obligatorias y este motor solo señala qué conviene revisar.

Incluye una implementación de referencia sin dependencias externas (`scorer.mjs` y `server.mjs`) alineada con las reglas base en `apps/web/src/lib/risk.ts`:

```bash
node --test services/risk-engine/server.test.mjs
PORT=8081 node services/risk-engine/server.mjs
```

Con `RISK_ENGINE_URL=http://127.0.0.1:8081` en `apps/web/.env.local`, la web consulta `POST /score` con un timeout de 4 s y, si falla, vuelve a las reglas base. Puede reemplazarse por un servicio FastAPI/LLM siempre que mantenga el contrato abajo.

## Contrato de API

`POST /score`, que la web llama así:

```json
{
  "supplier": "GAJM…EYLD",
  "supplier_name": "Constructora Orosí S.A.",
  "line_code": "5.02.02 Vías de comunicación",
  "amount": 15000000,
  "description": "Bacheo calle La Esperanza (ampliación)",
  "requested_at": "2026-12-07T15:00:00.000Z",
  "context": [
    {
      "supplier": "GCQO…OUOC",
      "line_code": "1.08.05 Mantenimiento de vías",
      "amount": 4500000,
      "description": "Bacheo calle La Esperanza",
      "status": "Executed",
      "requested_at": "2026-12-04T22:22:00.000Z"
    }
  ]
}
```

- `amount` va en colones (número, no stroops).
- `context` son las demás solicitudes de la misma institución, leídas de la cadena. `status` es `Requested`, `Approved`, `Rejected` o `Executed`.

Respuesta:

```json
{
  "score": 94,
  "level": "alto",
  "signals": [
    { "type": "sobreprecio", "detail": "₡15M frente a una referencia de ₡4,5M (+233 %)", "weight": 60 },
    { "type": "concentracion_proveedor", "detail": "El proveedor concentraría el 38 % del gasto", "weight": 25 }
  ],
  "explanation": "El monto supera significativamente…",
  "recommended_action": "Revisión manual antes de aprobar"
}
```

`level` usa estos rangos: `bajo` (<40), `medio` (40–69) y `alto` (≥70). El 70 coincide con `HIGH_RISK` del contrato, que desde ahí exige una justificación para aprobar.

## Tareas

Ver [docs/tareas/oscar-wu-ia.md](../../docs/tareas/oscar-wu-ia.md).
