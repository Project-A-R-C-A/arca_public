# Motor de riesgo (Oscar Wu)

Servicio Python + FastAPI que asigna un puntaje de riesgo a cada solicitud de gasto antes de que la Contraloría la revise. **No decide**: el contrato aplica las reglas obligatorias y este motor solo señala qué conviene revisar.

## Contrato de API que espera la web

`POST /score`

```json
{
  "institution": "Municipalidad de San José",
  "supplier": "Constructora A",
  "supplier_legal_id": "3-101-000001",
  "line_code": "5.02.02",
  "amount": 15000000,
  "description": "Reparación ruta 39",
  "invoice_sha256": "ab12…",
  "requested_at": "2026-12-07T15:00:00Z"
}
```

Respuesta:

```json
{
  "score": 94,
  "level": "alto",
  "signals": [
    { "type": "sobreprecio", "detail": "₡15M frente a un histórico de ₡4,5M (+233 %)", "weight": 60 },
    { "type": "concentracion_proveedor", "detail": "38 % de las adjudicaciones recientes", "weight": 25 }
  ],
  "explanation": "El monto supera significativamente…",
  "recommended_action": "Revisión manual antes de aprobar"
}
```

`level` usa estos rangos: `bajo` (<40), `medio` (40–69) y `alto` (≥70). El 70 coincide con `HIGH_RISK` del contrato, que desde ahí exige una justificación para aprobar.

## Tareas

Ver [docs/EQUIPO.md](../../docs/EQUIPO.md#oscar-wu-inteligencia-artificial).
