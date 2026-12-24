# Restaurante Caribbean Guadalupe: landing "La isla en 3D"

Página única para un restaurante de comida caribeña en Guadalupe, San José.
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
- `src/datos/platos.js`: los cuatro platos destacados; `pedido` debe coincidir con el nombre y precio de `menu.js`
- `src/plantillas.js` y `vite.config.js`: escriben los datos dentro del HTML al servir y compilar (en `<!--MENU-->`, `<!--PLATOS-->` y `<!--LISTA-PLATOS-->`)
- `src/estilos.css`: colores, medidas y duraciones en `:root`
- `src/main.js`: arranque, acordeón e índice del menú, y carga de la isla
- `src/pedido.js`: pedido desde el menú y los platos destacados, total y mensaje de WhatsApp
- `src/mesa.js`: platos destacados; se arrastran, se tocan o se escogen de la lista
- `src/movimiento.js`: preferencia de movimiento reducido y suavizado compartido
- `src/isla/isla.js`: escena de Three.js, todos los modelos hechos por código
- `src/isla/letras.json`: contornos de la palabra CARIBBEAN
- `docs/`: contenido y referencias internas, solo en local (no se sube)

## API de la isla
`montar(canvas, { quieto, colorAgua, alPerder })` devuelve `null` si no hay WebGL, o
`{ pausar, reanudar, avanzar(seg), girar(rad), info, destruir }`.
`colorAgua` debe ser igual a `--mar`, para que el mar se una con la sección siguiente.

## Reglas
- Español de Costa Rica, de vos.
- No inventar platos, precios, reseñas ni datos. Todo sale de `docs/contenido.md`.
- Los precios no incluyen 13 % de impuesto ni 10 % de servicio; la aclaración debe verse junto al menú.
- Enlaces externos solo a WhatsApp (50671517588), teléfono (+50640336977) y el Facebook del negocio.
- Paleta en `:root`: tinta, petróleo, terracota y dorado suave; el cliente pidió evitar colores llamativos. Solo el logo conserva los suyos. Sin fondos crema; degradados solo dentro de la escena 3D.
- Títulos en Fraunces. Texto, botones y todos los precios en Asap, que tiene el signo ₡.
- El orden cuenta un día: ejecutivo sobre blanco, sábado, noche oscura, menú sobre blanco, contacto en terracota.
- Escritorio (900 px o más): el inicio mide `100svh` menos la barra, y platos, ejecutivo, sábado, noche y visitanos caben cada una en una pantalla desde una ventana de 1352x632 (portátil de 1366x768 con el navegador abierto). Las medidas de `:root` miran ancho y alto; si se agrega texto, volver a medir.
- Texto de 16 px o más.
- Movimiento sobrio: `--dur`, `--dur-escena` y `SUAVIZADO`, nada más. El menú y el pedido no llevan coreografía.
- El dato de Google va siempre con su fecha.
- Respetar `prefers-reduced-motion`, mantener el botón Pausar y la foto de respaldo.
- Celular primero: sin scroll horizontal a 360 px y controles táctiles de 44 px o más (con mouse, los + del menú miden 36).
- El pie lleva "Elaborado por JC Analytics".
