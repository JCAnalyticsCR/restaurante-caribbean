import { defineConfig } from 'vite';
import { menuHtml, platosHtml, listaPlatosHtml } from './src/plantillas.js';

// Escribe el menú y los platos dentro del HTML al servir y al compilar,
// para que el texto exista sin JavaScript y Google lo lea.
const contenidoEnHtml = {
  name: 'contenido-en-html',
  transformIndexHtml: {
    order: 'pre', // antes de que Vite ajuste las rutas, para que también corrija las fotos de los platos
    handler: (html) =>
      html
        .replace('<!--PLATOS-->', platosHtml)
        .replace('<!--LISTA-PLATOS-->', listaPlatosHtml)
        .replace('<!--MENU-->', menuHtml)
  }
};

export default defineConfig({
  base: './', // rutas relativas: sirve igual en GitHub Pages y en un dominio propio
  plugins: [contenidoEnHtml],
  build: { chunkSizeWarningLimit: 800 } // Three.js va en su propio archivo y se carga aparte
});
