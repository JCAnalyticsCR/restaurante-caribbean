// Platos destacados: uno al frente y los vecinos atrás, en penumbra.
// Se arrastra, se toca un vecino o se escoge desde la lista.
import { quieto, SUAVIZADO } from './movimiento.js';

export function prenderMesa() {
  const mesa = document.getElementById('mesa');
  const platos = [...mesa.querySelectorAll('[data-plato]')];
  const opciones = [...document.querySelectorAll('[data-escoger]')];
  const pedir = [...document.querySelectorAll('[data-pedir-plato]')];
  const total = platos.length;

  let pos = 0, meta = 0; // plato al frente (con decimales al moverse) y plato al que va
  let arrastre = null, raf = 0, antes = 0;

  // Distancia al frente por el camino más corto: 0 al frente, -1 y 1 los vecinos.
  const distancia = (i, desde) => {
    const d = (((i - desde) % total) + total) % total;
    return d > total / 2 ? d - total : d;
  };

  const pintar = () => platos.forEach((p, i) => {
    const d = distancia(i, pos), lejos = Math.abs(d);
    p.style.transform = `translate(${(d * 45).toFixed(2)}%, ${(lejos * -20).toFixed(2)}%) scale(${(1 - 0.42 * Math.min(lejos, 1)).toFixed(3)}) rotate(${(d * 14).toFixed(2)}deg)`;
    p.style.opacity = lejos <= 1 ? (1 - 0.62 * lejos).toFixed(3) : Math.max(0, 0.38 * (2 - lejos)).toFixed(3);
    p.style.zIndex = String(10 - Math.round(lejos * 4));
  });

  const paso = (ahora) => {
    raf = 0;
    const cuadros = Math.max(0, Math.min((ahora - antes) / 16.7, 4));
    antes = ahora;
    if (!arrastre) {
      pos = quieto() ? meta : pos + (meta - pos) * (1 - (1 - SUAVIZADO) ** cuadros);
      if (Math.abs(meta - pos) < 0.002) pos = meta;
    }
    pintar();
    if (!arrastre && pos !== meta) mover();
  };
  const mover = () => {
    if (raf) return;
    antes = Math.max(antes, performance.now() - 16.7);
    raf = requestAnimationFrame(paso);
  };

  const irA = (n) => {
    meta = n;
    const frente = ((n % total) + total) % total;
    opciones.forEach((o, i) => o.setAttribute('aria-pressed', String(i === frente)));
    pedir.forEach((p, i) => { p.hidden = i !== frente; });
    platos.forEach((p, i) => { if (i === frente) p.removeAttribute('aria-hidden'); else p.setAttribute('aria-hidden', 'true'); });
    mover();
  };

  mesa.addEventListener('pointerdown', (e) => {
    if (e.button || arrastre) return;
    arrastre = { id: e.pointerId, x: e.clientX, inicio: pos, total: 0 };
    mesa.setPointerCapture(e.pointerId);
  });
  mesa.addEventListener('pointermove', (e) => {
    if (!arrastre || e.pointerId !== arrastre.id) return;
    arrastre.total = e.clientX - arrastre.x;
    pos = arrastre.inicio - arrastre.total / mesa.clientWidth * 1.8;
    mover();
  });
  const soltar = (e) => {
    if (!arrastre || e.pointerId !== arrastre.id) return;
    const { total: d } = arrastre;
    arrastre = null;
    if (e.type === 'pointerup' && Math.abs(d) < 6) {
      const r = mesa.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
      irA(meta + (x < 0.2 ? -1 : x > 0.8 ? 1 : 0));
    } else {
      // Un empujón corto alcanza para pasar al siguiente.
      irA(Math.round(pos - (Math.abs(d) > 40 ? Math.sign(d) * 0.35 : 0)));
    }
  };
  mesa.addEventListener('pointerup', soltar);
  mesa.addEventListener('pointercancel', soltar);

  opciones.forEach((o, i) => o.addEventListener('click', () => irA(meta + distancia(i, meta))));

  mesa.classList.add('es-viva');
  pintar();
}
