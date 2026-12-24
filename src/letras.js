// Parte los títulos [data-letras] en letras y lanza una ola al aparecer o al pasar el mouse.
import { quieto } from './movimiento.js';

function partir(titulo) {
  const texto = titulo.textContent.trim();
  titulo.setAttribute('aria-label', texto); // los lectores de pantalla leen la frase completa
  titulo.textContent = '';
  let i = 0;
  texto.split(/\s+/).forEach((palabra, n) => {
    if (n) titulo.append(' ');
    const p = document.createElement('span');
    p.className = 'palabra';
    p.setAttribute('aria-hidden', 'true');
    for (const c of palabra) {
      const l = document.createElement('span');
      l.className = 'letra';
      l.style.setProperty('--i', i++);
      l.textContent = c;
      p.append(l);
    }
    titulo.append(p);
  });
  return i;
}

export function prenderLetras() {
  const largos = new Map();
  const ola = (t) => {
    if (quieto() || t.hasAttribute('data-ola')) return;
    t.setAttribute('data-ola', '');
    setTimeout(() => t.removeAttribute('data-ola'), 900 + largos.get(t) * 28);
  };
  const vista = new IntersectionObserver((lista) => lista.forEach((x) => {
    if (x.isIntersecting) { vista.unobserve(x.target); ola(x.target); }
  }), { threshold: 0.6 });
  document.querySelectorAll('[data-letras]').forEach((t) => {
    largos.set(t, partir(t));
    t.style.pointerEvents = 'auto';
    t.addEventListener('pointerenter', () => ola(t));
    vista.observe(t);
  });
}
