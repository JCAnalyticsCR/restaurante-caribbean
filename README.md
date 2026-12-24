# Restaurante Caribbean Guadalupe

Landing con una isla 3D interactiva, hecha con Vite, Three.js y JavaScript sin framework.

## Abrir el proyecto
Requiere Node 20.19 o superior.

```bash
npm install
npm run dev
```

Abrí la dirección que muestra la terminal (normalmente http://localhost:5173).
Abrir `index.html` con doble clic no funciona: necesita el servidor.

## Publicar
Vista previa: https://jcanalyticscr.github.io/restaurante-caribbean/

`npm run publicar` compila y sube `dist/` a la rama `gh-pages`, que es la que sirve GitHub Pages.
Las rutas son relativas, así que `dist/` también funciona en la raíz de un dominio propio.

Al pasar al dominio final: quitar `noindex` y cambiar la dirección de `og:image` en `index.html`.

Elaborado por JC Analytics.
