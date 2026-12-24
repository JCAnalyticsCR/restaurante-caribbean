# Restaurante Caribbean Guadalupe: landing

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
- `src/main.js`: arranque y ventana del menú (abrir, cerrar, índice y acordeón)
- `src/pedido.js`: pedido desde el menú y los platos destacados, total y mensaje de WhatsApp
- `src/mesa.js`: platos destacados; se arrastran, se tocan o se escogen de la lista
- `src/movimiento.js`: preferencia de movimiento reducido y suavizado compartido
- `src/isla/`: portada 3D anterior, guardada pero sin uso; la página no la carga
- `docs/`: contenido y referencias internas, solo en local (no se sube)

## Reglas
- Español de Costa Rica, de vos.
- No inventar platos, precios, reseñas ni datos. Todo sale de `docs/contenido.md`.
- Los precios no incluyen 13 % de impuesto ni 10 % de servicio; la aclaración debe verse junto al menú.
- Enlaces externos solo a WhatsApp (50671517588), teléfono (+50640336977), el Facebook del negocio y su ficha de Google Maps (mapa y ruta en `#visitanos`), y jcanalytic.com en el pie.
- Paleta en `:root`: tinta, petróleo, terracota y dorado suave; el cliente pidió evitar colores llamativos. Solo el logo conserva los suyos. Sin fondos crema; los fundidos de la portada ya vienen dentro de `portada-escritorio.webp` y `portada-celular.webp`; no agregar máscaras ni degradados en CSS.
- La franja de la portada (`PORTADA_FRANJA` en `src/plantillas.js`) lleva nombres y precios iguales a los de `menu.js`, y platos distintos a los de `platos.js`.
- Las fotos de portada, platos destacados, ejecutivo, sábado, noche y sabores son de banco (Pexels y Unsplash, licencia gratuita con uso comercial), no de platos del restaurante: mantener el aviso "Fotos de referencia" en platos, sábado y sabores. Las del sábado son una sopa y una bebida parecidas a la sopita de mondongo y al aguazapo; no está confirmado que lo sean. En los platos destacados la foto debe mostrar el mismo tipo de plato que se nombra. No repetir una foto en dos secciones. Fuentes en `README.md`. Cambiarlas cuando el cliente mande las suyas.
- Títulos en Fraunces. Texto, botones y todos los precios en Asap, que tiene el signo ₡.
- El orden cuenta un día: ejecutivo sobre blanco, sábado, noche oscura, seis fotos sobre petróleo, contacto en terracota.
- El menú completo es una ventana (`<dialog id="menu">`) y no una sección: solo la abren los enlaces con `data-abrir-menu`. "Atrás", Escape, la × y tocar afuera la cierran.
- Escritorio (900 px o más): el inicio mide `100svh` menos la barra, y platos, ejecutivo, sábado, noche, sabores y visitanos caben cada una en una pantalla desde una ventana de 1352x632 (portátil de 1366x768 con el navegador abierto). Las medidas de `:root` miran ancho y alto; si se agrega texto, volver a medir.
- Texto de 16 px o más.
- Movimiento sobrio: solo las duraciones de `:root` y `SUAVIZADO`. El menú y el pedido no llevan coreografía.
- El dato de Google va siempre con su fecha.
- Respetar `prefers-reduced-motion`.
- Celular primero: sin scroll horizontal a 360 px y controles táctiles de 44 px o más (con mouse, los + del menú miden 36).
- El pie lleva "Elaborado por" con el logo y el nombre de JC Analytics, enlazados a https://www.jcanalytic.com/ en otra pestaña.
