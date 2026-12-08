# Frontend de Arca: guía para Oscar Wu

> Para tu IA: leé primero [AGENTS.md](../../AGENTS.md) y esta guía completa. Las reglas de la sección "Lo que no queremos" son obligatorias, no sugerencias.

**Objetivo:** que la demo se vea como un producto hecho por un equipo con criterio, no como una plantilla generada por IA. Un jurado ve decenas de demos con la misma cara (Inter, degradado morado, tarjetas con sombra, íconos genéricos). La nuestra tiene que verse distinta y seria, porque le hablamos a la Contraloría y a quien maneja dinero público.

**Fecha:** pantallas listas el **domingo 7** en la noche, para grabar el video el lunes.

## Qué pantallas (solo estas dos)

La demo muestra **una sola funcionalidad**: el contrato impide el pago que rompe las reglas y paga directo al proveedor. Todo lo demás (fiscalizador, financiador, reportes) queda fuera del menú hasta el sprint. **No las rediseñes.**

| Ruta | Archivo | Qué tiene que lograr |
|---|---|---|
| `/` | `src/app/page.tsx`, `src/components/demo-panel.tsx` | Contar la historia en 3 bloques: **reglas del fondo → intentá pagar → la prueba es pública**. Es el 90 % de la demo. |
| `/explorar` y `/explorar/[id]` | `src/app/explorar/…` | "Seguir el dinero": que un ciudadano entienda en 10 segundos a quién se le pagó, para qué y dónde verificarlo. |

El texto ya está escrito y revisado: **no lo cambies** sin hablarlo con Josué Valles. Si un texto no cabe en el diseño, avisá.

## Lo que no queremos (estética de IA)

**Tipografía**
- ❌ Inter, Geist, Poppins, Montserrat, DM Sans, Space Grotesk ni Plus Jakarta: son las que usa cualquier plantilla. Hoy tenemos Geist: hay que cambiarla.
- ❌ Títulos gigantes en negrita extrema con `tracking-tight` en todo.
- ❌ Texto con degradado.

**Íconos e imágenes**
- ❌ **Nada generado con IA:** ni ilustraciones, ni íconos, ni "personas sonrientes", ni fondos 3D, ni el logo.
- ❌ Emojis como íconos (🔒 ✅ 💸).
- ❌ Un ícono pegado a cada título solo para decorar. Si un ícono no ayuda a entender algo, no va.

**Composición**
- ❌ Degradados morados o azules, glassmorphism, brillos, blobs y sombras grandes.
- ❌ Todo dentro de tarjetas con borde redondeado grande y sombra (`rounded-2xl shadow-xl`).
- ❌ La fila de tres "features" con ícono, título y dos líneas.
- ❌ Animaciones que no comunican nada (aparecer al hacer scroll, rebotar, flotar).

## Lo que sí queremos

**Dirección:** un documento público confiable, más cerca de un informe de la Contraloría, de un periódico serio o de un sitio de datos abiertos que de una startup cripto. Sobrio, con jerarquía clara y números que se leen bien.

**Tipografía** (elegí una combinación y mantenela en todo):
- Texto: **Public Sans** (hecha para gobierno), **IBM Plex Sans** o **Source Sans 3**.
- Títulos, si querés contraste: una serif sobria como **Source Serif 4** o **IBM Plex Serif**.
- Números, montos y hashes: **IBM Plex Mono** o **JetBrains Mono**, con `tabular-nums` para que las columnas se alineen.
- Se cargan con `next/font/google` en `src/app/layout.tsx` y se conectan en `@theme` de `src/app/globals.css`.

**Color:**
- Base neutra (papel y tinta) y **un solo color de marca**.
- Dos colores de estado con significado fijo: **rechazado** y **pagado**. No los uses para decorar.
- Todo vive en `@theme` de `globals.css`: cambiás ahí y se actualiza el sitio.
- Contraste mínimo AA (4,5:1 en texto). Revisalo con el inspector del navegador.

**Íconos:**
- Pocos, de **un solo set**, dibujados por personas: [Phosphor](https://phosphoricons.com) o [Lucide](https://lucide.dev), en un solo grosor y tamaño.
- Mejor todavía: sin íconos, con buena tipografía y espacio.

**Logo:**
- Por ahora, la palabra **Arca** bien compuesta con la tipografía elegida.
- Un símbolo solo si lo dibujás vos (en Figma o a mano), nunca generado.

**Imágenes:**
- Si hace falta alguna, que sean capturas reales del producto o de stellar.expert. Nada de stock ni IA.

## Detalles que hacen que se vea profesional

- **Estados del intento de pago:** son el corazón de la demo y hoy son cajas de color.
  - Esperando: el pago correcto tarda unos 15 s y son tres transacciones. Mostrá en qué paso va.
  - Rechazado: la regla que falló tiene que leerse de un vistazo.
  - Pagado: el saldo del proveedor antes y después es el dato más importante; que se destaque.
- **Números:** montos alineados a la derecha, con `tabular-nums`, y el símbolo ₡ en la misma tipografía.
- **Hashes y direcciones:** monoespaciadas, cortadas (`GAJM…EYLD`) y con enlace a stellar.expert.
- **Celular:** la demo se va a abrir en teléfonos. Probala a 375 px de ancho y que no haya scroll horizontal.
- **Foco y teclado:** los botones tienen que verse enfocados (`focus-visible`) y funcionar con Tab y Enter.
- **Sin layout shift:** cuando aparece el resultado, que no salte todo el contenido.

## Lo que no se toca

- `src/app/demo-actions.ts`, `src/lib/chain.ts`, `src/lib/demo.ts` y `src/app/actions.ts`: son la lógica que habla con el contrato. Si necesitás otro dato del resultado (por ejemplo, el paso en curso), pedíselo a Josué Valles.
- Los textos, salvo que lo hablemos.
- Las rutas que no están en el menú.

## Cómo entregar

1. Una rama por cambio grande: `diseño/tipografia-y-color`, `diseño/portada`, `diseño/explorador`.
2. PR contra `main` con **captura antes y después**, en escritorio y en celular.
3. El CI tiene que pasar (tipos y build). Corré `pnpm typecheck` antes de subir.
4. El domingo, capturas finales para el pitch deck de Josué V.

## Checklist antes de pedir revisión

- [ ] Ninguna fuente de la lista prohibida.
- [ ] Cero íconos, imágenes o logo generados con IA. Cero emojis.
- [ ] Un solo color de marca; rojo y verde solo para rechazado y pagado.
- [ ] Contraste AA en todo el texto.
- [ ] Probado a 375 px y en escritorio, sin scroll horizontal.
- [ ] Los cinco intentos de pago funcionan y se ven bien en sus tres estados.
- [ ] Montos con `tabular-nums` y hashes en monoespaciada.
- [ ] `pnpm typecheck` sin errores.
