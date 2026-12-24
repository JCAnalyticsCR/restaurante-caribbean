// Movimiento compartido por toda la página. Las duraciones de CSS están en :root (--dur, --dur-escena).
const consulta = window.matchMedia('(prefers-reduced-motion: reduce)');
export const quieto = () => consulta.matches;
export const alCambiar = (fn) => consulta.addEventListener('change', () => fn(consulta.matches));
export const SUAVIZADO = 0.12; // cuánto se acerca a su destino, por fotograma de 60 Hz, lo que se arrastra
