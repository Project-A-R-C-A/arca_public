# Tareas de Oscar: diseño y full stack

> Para tu IA: leé [AGENTS.md](../../AGENTS.md) (sobre todo la parte de Next.js 16.5) y `apps/web/src/components/ui.tsx`.

**Tu trabajo en una frase:** que la demo se vea como un producto, no como un prototipo, y que las firmas salgan de una wallet real.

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

## Tareas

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

## Reglas rápidas

- Todo lo que lee la cadena va dentro de `<Suspense>`.
- Los formularios usan server actions (`src/app/actions.ts`) con `useActionState`.
- Probá en móvil: a los grids les ponemos `grid-cols-1` para que no se desborden.
- Un PR por pantalla o por cambio grande, con captura de antes y después.
