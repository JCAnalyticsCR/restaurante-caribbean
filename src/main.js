import { prenderMesa } from './mesa.js';
import { prenderPedido } from './pedido.js';
import { quieto, alCambiar } from './movimiento.js';

prenderMesa();
prenderMenu();
prenderPedido();
prenderIsla();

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

// La isla se descarga aparte: la página ya se lee y se usa mientras llega.
async function prenderIsla() {
  const heroe = document.getElementById('inicio');
  const controles = document.getElementById('controles');
  const pausa = document.getElementById('pausa');
  const mostrar = (si) => { heroe.classList.toggle('con-isla', si); controles.hidden = !si; };

  try {
    const { montar } = await import('./isla/isla.js');
    const isla = montar(document.getElementById('isla'), {
      quieto: quieto(),
      colorAgua: '#24424C', // debe ser igual a --mar para unirse con la sección de abajo
      alPerder: () => mostrar(false)
    });
    if (!isla) return; // sin WebGL queda la foto

    let mueve = !quieto();
    const mover = (si) => {
      mueve = si;
      if (si) isla.reanudar(); else isla.pausar();
      pausa.textContent = si ? 'Pausar' : 'Animar';
    };
    pausa.addEventListener('click', () => mover(!mueve));
    alCambiar((sinMovimiento) => mover(!sinMovimiento));
    mover(mueve);
    mostrar(true);
  } catch (error) {
    console.error('No se pudo cargar la isla 3D; queda la foto.', error);
  }
}
