// Mesa giratoria de platos estrella: CSS 3D, se arrastra o se escoge desde la lista.
import { quieto } from './movimiento.js';

const CUARTO = Math.PI / 2; // cuatro platos, uno cada 90 grados

// Posición de un plato según su ángulo; 0 es al frente.
const sitio = (ang) => {
  const f = (Math.cos(ang) + 1) / 2;
  const s = 0.56 + 0.44 * f;
  return `translate3d(${(Math.sin(ang) * 56).toFixed(2)}%, ${(-96 + f * 78).toFixed(2)}%, ${(f * 60 + 30).toFixed(1)}px) scale(${s.toFixed(3)})`;
};

export function prenderMesa() {
  const mesa = document.getElementById('mesa');
  const base = mesa.querySelector('[data-base]');
  const tapa = mesa.querySelector('[data-tapa]');
  const platos = [...mesa.querySelectorAll('[data-plato]')];
  const opciones = [...document.querySelectorAll('[data-escoger]')];
  const disco = document.getElementById('disco');

  // El grosor de la mesa son discos apilados.
  for (let i = 0; i < 13; i++) {
    const capa = document.createElement('div');
    capa.className = 'mesa__capa';
    capa.style.background = i > 9 ? 'var(--naranja)' : 'var(--coral-texto)';
    capa.style.transform = `translateZ(${i * 3 - 38}px)`;
    disco.insertBefore(capa, tapa);
  }

  let ang = 0, meta = 0;                    // ángulo actual y ángulo al que va
  let giro = 0;                             // velocidad, para ladear los platos
  let ix = 0, iy = 0, tx = 0, ty = 0;       // inclinación actual y deseada
  let arrastre = null, raf = 0;

  const pintar = () => {
    platos.forEach((p, i) => { p.style.transform = `${sitio(ang + i * CUARTO)} rotate(${(giro * 1.6).toFixed(2)}deg)`; });
    tapa.style.transform = `translateZ(2px) rotate(${(-ang * 180 / Math.PI).toFixed(2)}deg)`;
    base.style.transform = `rotateX(${iy.toFixed(2)}deg) rotateY(${ix.toFixed(2)}deg)`;
  };
  const paso = () => {
    raf = 0;
    const antes = ang;
    if (!arrastre) ang += (meta - ang) * (quieto() ? 1 : 0.11);
    giro = quieto() ? 0 : giro + ((ang - antes) * 40 - giro) * 0.25;
    ix += (tx - ix) * 0.12;
    iy += (ty - iy) * 0.12;
    pintar();
    if (arrastre || Math.abs(meta - ang) > 0.001 || Math.abs(tx - ix) + Math.abs(ty - iy) > 0.02 || Math.abs(giro) > 0.02) mover();
  };
  const mover = () => { if (!raf) raf = requestAnimationFrame(paso); };

  const alFrente = () => ((-Math.round(meta / CUARTO) % 4) + 4) % 4;
  const marcar = (n) => opciones.forEach((o, i) => o.setAttribute('aria-pressed', String(i === n)));

  mesa.addEventListener('pointermove', (e) => {
    const r = mesa.getBoundingClientRect();
    if (arrastre) {
      const d = e.clientX - arrastre.x;
      arrastre.x = e.clientX; arrastre.total += d; arrastre.ultimo = d;
      ang += d / r.width * 3.2;
    }
    if (e.pointerType === 'mouse' && !quieto()) {
      tx = ((e.clientX - r.left) / r.width - 0.5) * 14;
      ty = -((e.clientY - r.top) / r.height - 0.5) * 10;
    }
    mover();
  });
  mesa.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    arrastre = { x: e.clientX, total: 0, ultimo: 0 };
    mesa.setPointerCapture(e.pointerId);
    mesa.style.cursor = 'grabbing';
  });
  const soltar = () => {
    if (!arrastre) return;
    const a = arrastre;
    arrastre = null;
    mesa.style.cursor = 'grab';
    if (Math.abs(a.total) >= 6) meta = Math.round((ang + a.ultimo * 0.03) / CUARTO) * CUARTO;
    marcar(alFrente());
    mover();
  };
  mesa.addEventListener('pointerup', soltar);
  mesa.addEventListener('pointercancel', soltar);
  mesa.addEventListener('pointerleave', () => { tx = ty = 0; mover(); });

  opciones.forEach((o, i) => o.addEventListener('click', () => {
    let d = (alFrente() - i + 4) % 4;
    if (d === 3) d = -1; // por el camino más corto
    meta = (Math.round(meta / CUARTO) + d) * CUARTO;
    marcar(i);
    mover();
  }));

  pintar();
}
