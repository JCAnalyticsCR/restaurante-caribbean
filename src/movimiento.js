// Preferencia "reducir movimiento" del sistema, compartida por toda la página.
const consulta = window.matchMedia('(prefers-reduced-motion: reduce)');
export const quieto = () => consulta.matches;
export const alCambiar = (fn) => consulta.addEventListener('change', () => fn(consulta.matches));
