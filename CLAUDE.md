# Restaurante Caribbean Guadalupe: landing "La isla en 3D"

Página de una sola pantalla para un restaurante de comida caribeña en Guadalupe, San José.
**Meta:** que la persona reserve o pida por WhatsApp.

## Comandos
- `npm install` la primera vez
- `npm run dev` servidor local
- `npm run build` compila a `dist/`
- `npm run preview` revisa lo compilado
- `npm run publicar` compila y publica `dist/` en la rama `gh-pages`

## Estructura
- `index.html`: textos y secciones
- `src/datos/menu.js`: menú completo y precios, única fuente
- `src/datos/platos.js`: los cuatro platos de la mesa giratoria
- `src/plantillas.js` y `vite.config.js`: escriben los datos dentro del HTML al servir y compilar (en `<!--MENU-->`, `<!--PLATOS-->` y `<!--LISTA-PLATOS-->`)
- `src/estilos.css`: colores y medidas en `:root`
- `src/main.js`: arranque, acordeón del menú y carga de la isla
- `src/pedido.js`: pedido desde el menú, total y mensaje de WhatsApp
- `src/letras.js`: letras que brincan en los títulos `[data-letras]`
- `src/mesa.js`: mesa giratoria en CSS 3D
- `src/isla/isla.js`: escena de Three.js, todos los modelos hechos por código
- `src/isla/letras.json`: contornos de CARIBBEAN sacados de la fuente Caprasimo
- `docs/`: contenido y referencias internas, solo en local (no se sube)

## API de la isla
`montar(canvas, { quieto, colorAgua, alPerder })` devuelve `null` si no hay WebGL, o
`{ pausar, reanudar, avanzar(seg), girar(rad), info, destruir }`.
`colorAgua` debe ser igual a `--celeste`, para que el mar se una con la sección siguiente.

## Reglas
- Español de Costa Rica, de vos.
- No inventar platos, precios, reseñas ni datos. Todo sale de `docs/contenido.md`.
- Los precios no incluyen 13 % de impuesto ni 10 % de servicio; la aclaración debe verse junto al menú.
- Enlaces externos solo a WhatsApp (50671517588), teléfono (+50640336977) y el Facebook del negocio.
- Colores planos del logo. Nada de fondos crema ni degradados genéricos.
- Fuente Asap: tiene el signo ₡. Antes de cambiarla, comprobar que la nueva también lo tenga.
- Respetar `prefers-reduced-motion`, mantener el botón Pausar y la foto de respaldo.
- Celular primero: sin scroll horizontal a 390 px y botones de 44 px o más.
- El pie lleva "Elaborado por JC Analytics".
