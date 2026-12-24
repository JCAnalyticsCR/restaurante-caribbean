// Funciones puras que convierten los datos en HTML. Las usa vite.config.js.
import { MENU } from './datos/menu.js';
import { PLATOS } from './datos/platos.js';

const precio = (lista) => lista.map((p) => '₡' + p).join(' / ');

export const platosHtml = () =>
  PLATOS.map((p) => `
          <div class="mesa__plato" data-plato><span class="mesa__sombra" aria-hidden="true"></span><img src="${p.img}" alt="${p.alt}" draggable="false"></div>`).join('');

export const listaPlatosHtml = () =>
  PLATOS.map((p, i) => `
          <li><button type="button" class="opcion" data-escoger="${i}" aria-pressed="${i === 0}">
            <span><strong>${p.nombre}</strong><small>${p.detalle}</small></span><span class="opcion__precio">₡${p.precio}</span>
          </button></li>`).join('');

export const menuHtml = () =>
  MENU.map(([nombre, nota, platos], i) => `
        <div class="categoria${i === 0 ? ' es-abierta' : ''}">
          <h3><span class="categoria__titulo">${nombre}</span><button type="button" class="categoria__boton" aria-expanded="${i === 0}" aria-controls="cat-${i}">${nombre}<span class="categoria__signo" aria-hidden="true"></span></button></h3>
          <div class="categoria__lista" id="cat-${i}">${nota ? `
            <p>${nota}</p>` : ''}
            <ul>${platos.map(([n, ...p]) => `<li><span>${n}</span><b>${precio(p)}</b></li>`).join('')}</ul>
          </div>
        </div>`).join('');
