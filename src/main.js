import { prenderMesa } from './mesa.js';
import { prenderPedido } from './pedido.js';

prenderMesa();
prenderMenu();
prenderPedido();

// El menú es una ventana que solo se abre con sus botones. "Atrás" en el celular la cierra.
function prenderMenu() {
  const menu = document.getElementById('menu'), cuerpo = document.getElementById('menu-cuerpo');
  const pedido = document.getElementById('pedido'), barra = document.getElementById('barra-pedido');
  const enDireccion = () => location.hash === '#menu';
  if (enDireccion()) history.replaceState(null, '', location.pathname + location.search);

  document.querySelectorAll('[data-abrir-menu]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    if (menu.open) return;
    history.pushState(null, '', '#menu');
    menu.append(barra); // para ver el pedido sin salir del menú
    menu.showModal();
    cuerpo.focus({ preventScroll: true });
  }));
  menu.addEventListener('close', () => {
    pedido.before(barra);
    if (enDireccion()) history.back();
  });
  window.addEventListener('popstate', () => {
    if (!menu.open || enDireccion()) return;
    if (pedido.open) { pedido.close(); history.pushState(null, '', '#menu'); } else menu.close();
  });
  document.getElementById('menu-cerrar').addEventListener('click', () => menu.close());
  menu.addEventListener('click', (e) => { if (e.target === menu) menu.close(); }); // toque fuera de la ventana

  // Acordeón (solo se nota en celular)
  const categorias = [...menu.querySelectorAll('.categoria')];
  categorias.forEach((c) => {
    c.querySelector('.categoria__boton').addEventListener('click', () => {
      const antes = c.getBoundingClientRect().top;
      const abrir = !c.classList.contains('es-abierta');
      categorias.forEach((x) => {
        const si = x === c && abrir;
        x.classList.toggle('es-abierta', si);
        x.querySelector('.categoria__boton').setAttribute('aria-expanded', String(si));
      });
      // Al cerrarse la categoría de arriba, la que se tocó se queda en su sitio.
      cuerpo.scrollBy({ top: c.getBoundingClientRect().top - antes, behavior: 'instant' });
    });
  });

  // El índice lleva a cada categoría sin tocar la dirección y marca la que se está leyendo.
  const enlaces = [...menu.querySelectorAll('.indice a')];
  let tocada = null; // la que se acaba de tocar manda, aunque el final de la lista no la deje subir
  const marcar = (id) => enlaces.forEach((a) => a.classList.toggle('es-actual', a.hash === `#${id}`));
  enlaces.forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    tocada = a.hash.slice(1);
    document.getElementById(tocada).scrollIntoView({ block: 'start' });
    marcar(tocada);
  }));
  cuerpo.addEventListener('scroll', () => {
    if (tocada) { tocada = null; return; }
    const linea = cuerpo.getBoundingClientRect().top + cuerpo.clientHeight * 0.3;
    const alFinal = cuerpo.scrollTop + cuerpo.clientHeight >= cuerpo.scrollHeight - 2;
    const leida = alFinal ? categorias.at(-1) : categorias.findLast((c) => c.getBoundingClientRect().top <= linea);
    marcar((leida || categorias[0]).id);
  }, { passive: true });
  marcar(categorias[0].id);
}
