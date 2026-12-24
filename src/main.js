import { prenderMesa } from './mesa.js';
import { prenderPedido } from './pedido.js';

prenderMesa();
prenderMenu();
prenderPedido();

// Acordeón del menú (solo se nota en celular)
function prenderMenu() {
  const categorias = [...document.querySelectorAll('.categoria')];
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
      window.scrollBy({ top: c.getBoundingClientRect().top - antes, behavior: 'instant' });
    });
  });

  // Marca en el índice la categoría que se está leyendo.
  const enlaces = [...document.querySelectorAll('.indice a')];
  const vista = new IntersectionObserver((lista) => lista.forEach((x) => {
    if (x.isIntersecting) enlaces.forEach((a) => a.classList.toggle('es-actual', a.hash === `#${x.target.id}`));
  }), { rootMargin: '-20% 0px -75%' });
  categorias.forEach((c) => vista.observe(c));
}
