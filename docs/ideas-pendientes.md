# Ideas pendientes

Ideas para después de la demo. No están en el alcance de la hackathon.

## Tomadas de soroban-pulse (5 dic 2026)

Vienen de [ceshez/soroban-pulse](https://github.com/ceshez/soroban-pulse), otro proyecto de la Pura Vida Hackathon. El repo **no tiene licencia**: tomamos solo las ideas y escribimos el código desde cero, sin copiar.

### 1. Registro vigente (recomendada)

Una tarjeta en `/verificar` o `/explorar/[id]` que diga cuánto tiempo más existe el registro en la red. Por ejemplo: "vigente hasta el ledger X (≈ N días)".

- **Por qué:** en Soroban, el estado que nadie renueva se archiva. Un auditor necesita saber que el registro de un fondo público no va a desaparecer, y a los jueces de Stellar les muestra que entendemos la plataforma.
- **Problema real en Arca:** el contrato llama a `extend_ttl` (umbral de 30 días, renovación a 120) solo cuando escribe (`contracts/aerarium/src/lib.rs`, en `next_id` y `set_persistent`). Si nadie toca un presupuesto en 120 días, se archiva.
- **Cómo hacerlo (unas 80 líneas):**
  1. `getLedgerEntries` de la instancia del contrato con `new Contract(id).getFootprint()`. Devuelve `liveUntilLedgerSeq`.
  2. Del valor de la instancia (`scvContractInstance`) sacar `executable.wasmHash` y pedir también la entrada `contractCode`.
  3. Opcional: el TTL de la clave persistente de un presupuesto concreto.
  4. Estimar los días con `(liveUntil - ledgerActual) × segundos por ledger / 86400`. El tiempo por ledger se saca de `getLedgers`, promediando varios ledgers, con 5 s si no hay dato.
  5. Mostrar "sin dato" cuando el RPC no devuelva la clave. **No** decir "archivado" porque no está demostrado.
- **Para el scope of work:** una renovación automática de registros, ya sea con un job que llame a `extend_ttl` o con una función `bump` del contrato, para que ningún registro dependa de que alguien lo vuelva a escribir.

### 2. Simulación previa en el fiscalizador (opcional)

Antes de aprobar o pagar, simular `execute_expense` y mostrar: "si se pagara ahora, el contrato lo rechazaría por X".

- Refuerza el mensaje central de la demo: el control antes del pago.
- Ya simulamos dentro de `prepareTransaction` y tenemos `explain()` en `apps/web/src/lib/chain.ts`. Lo nuevo es mostrar el resultado **antes** de firmar, no solo cuando falla.

### No vale la pena traer

- **El servidor MCP:** en soroban-pulse está vacío.
- **El decodificador XDR y el debugger:** son para desarrolladores. Nuestros usuarios son municipalidades, ONG y la Contraloría, y el explorador ya cuenta la historia.
- **Stellar Wallets Kit y Cavos:** firmamos desde el servidor, y la conexión de wallets ya está asignada a Oscar Wu.
