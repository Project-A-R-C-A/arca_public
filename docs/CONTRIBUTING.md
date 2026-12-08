# Cómo contribuir

## Primera vez

1. Pedile a Josué Valles acceso de escritura al repo (o hacé un fork).
2. Cloná y leé [AGENTS.md](../AGENTS.md). Si usás una IA para programar, que lo lea también: ahí está todo el contexto.
3. Para la web, copiá `apps/web/.env.example` a `apps/web/.env.local` y pedile a Josué Valles las llaves de **Testnet** por un canal privado. Después:

```bash
cd apps/web
pnpm install
pnpm test
pnpm dev     # http://localhost:3000
```

Para el contrato necesitás Rust, el target `wasm32v1-none` y el [Stellar CLI](https://developers.stellar.org/docs/tools/cli):

```bash
rustup target add wasm32v1-none
cargo test
```

## Flujo de trabajo

```bash
git checkout main && git pull
git checkout -b feat/mi-tarea
# … cambios …
git add -A && git commit -m "feat(web): conectar Freighter en el fiscalizador"
git push -u origin feat/mi-tarea
gh pr create --fill     # o desde GitHub
```

- **Un PR por tarea.** Es mejor uno pequeño hoy que uno enorme el lunes.
- La descripción, corta: qué cambia, cómo se probó y una captura si cambia la interfaz.
- Antes de abrirlo:
  - si tocaste la web: `pnpm test`, `pnpm exec tsc --noEmit` y `pnpm build`;
  - si tocaste el contrato: `cargo test`.
  - si tocaste el motor de riesgo: `node --test services/risk-engine/server.test.mjs`.
- Josué Valles revisa y hace merge. Nadie hace push directo a `main`.

## Qué no subir nunca

- `.env.local`, llaves secretas (`S…`) o frases semilla, ni siquiera de Testnet.
- Datos reales de personas, empresas o instituciones.
- Archivos grandes: datasets o PDF. Si hacen falta, se comparten aparte y se documenta de dónde se bajan.
