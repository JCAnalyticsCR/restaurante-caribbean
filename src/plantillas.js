// Funciones puras que convierten los datos en HTML. Las usa vite.config.js.
import { MENU } from './datos/menu.js';
import { PLATOS } from './datos/platos.js';

// Nombre completo para el pedido: "Con pollo" solo se entiende dentro de su categoría.
const minuscula = (n) => n[0].toLowerCase() + n.slice(1);
const NOMBRE_PEDIDO = {
  'Rice and beans': (n) => `Rice and beans ${minuscula(n)}`,
  'Ensaladas': (n) => `Ensalada ${minuscula(n)}`,
  'Bebidas naturales': (n) => `Natural ${minuscula(n)}`,
  'Niños': (n) => `${n} (menú de niños)`
};
const precios = (categoria, nombre, lista) => {
  const completo = NOMBRE_PEDIDO[categoria]?.(nombre) ?? nombre;
  return lista.map((p) => `<span class="precio" data-plato-menu="${completo}" data-precio="${p.replace('.', '')}"><b>₡${p}</b></span>`).join('');
};

// Los cuatro platos, uno sobre otro; src/mesa.js los acomoda. Sin JavaScript se ve el primero.
export const platosHtml = () =>
  PLATOS.map((p, i) => `
          <div class="mesa__plato" data-plato${i ? ' aria-hidden="true"' : ''}><img src="${p.img}" alt="${p.alt}" draggable="false"></div>`).join('');

export const listaPlatosHtml = () => `
          <ul>${PLATOS.map((p, i) => `
            <li><button type="button" class="opcion" data-escoger="${i}" aria-pressed="${i === 0}">
              <span class="opcion__nombre">${p.nombre}</span> <span class="opcion__precio">₡${p.precio}</span> <span class="opcion__detalle">${p.detalle}</span>
            </button></li>`).join('')}
          </ul>${PLATOS.map((p, i) => `
          <div class="botones" data-pedir-plato="${i}"${i ? ' hidden' : ''}>${p.pedido.map(([texto, clave]) => `<button type="button" class="boton boton--amarillo" data-pedir="${clave}">${texto}</button>`).join('')}</div>`).join('')}`;

// Índice de categorías (se ve en escritorio) y el menú, que en celular es un acordeón.
export const menuHtml = () => `
          <nav class="indice" aria-label="Categorías del menú"><ul>${MENU.map(([nombre], i) => `<li><a href="#categoria-${i}">${nombre}</a></li>`).join('')}</ul></nav>
          <div class="menu__lista">${MENU.map(([nombre, nota, platos], i) => `
        <div class="categoria${i === 0 ? ' es-abierta' : ''}" id="categoria-${i}">
          <h3><span class="categoria__titulo">${nombre}</span><button type="button" class="categoria__boton" aria-expanded="${i === 0}" aria-controls="cat-${i}">${nombre}<span class="categoria__signo" aria-hidden="true"></span></button></h3>
          <div class="categoria__lista" id="cat-${i}">${nota ? `
            <p>${nota}</p>` : ''}
            <ul>${platos.map(([n, ...p]) => `<li><span>${n}</span><span class="precios">${precios(nombre, n, p)}</span></li>`).join('')}</ul>
          </div>
        </div>`).join('')}
          </div>`;
