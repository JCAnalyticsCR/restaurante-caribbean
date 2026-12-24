/* Plato, arena, hoja de plátano, palmeras y casita limonense */
import { Vector3, CylinderGeometry, LatheGeometry, CatmullRomCurve3, BufferGeometry, Float32BufferAttribute, SphereGeometry } from 'three';
import { entre, ruido, lim, suave, mezcla, pieza, mover, unir, caja, v2, forma, extruir, malla2 } from './util.js';

export const PLATO = 3.45;
const ARENA = 2.4;
export const alto = (r) => 0.1 + 0.4 * Math.pow(Math.max(0, (r - 2.25) / (PLATO - 2.25)), 1.35);
export const altoArena = (x, z) => { const r = Math.hypot(x, z) / ARENA; return 0.1 + 0.3 * Math.pow(Math.max(0, 1 - r * r), 0.8); };
export const suelo = (x, z) => Math.max(altoArena(x, z), alto(Math.hypot(x, z)));

/* sombra de contacto: [x, z, radio, fuerza] de cada cosa apoyada */
const APOYOS = [[-0.15, -0.75, 1.75, 0.6], [1.45, -0.45, 1.05, 0.55], [-1.55, -0.8, 0.45, 0.5], [2.15, 1.0, 0.75, 0.6], [-2.05, 0.75, 0.85, 0.5]];
const contacto = (x, z) => APOYOS.reduce((s, a) => s * (1 - a[3] * Math.exp(-((x - a[0]) ** 2 + (z - a[1]) ** 2) / (a[2] * a[2] * 0.7))), 1);

export function plato(seg) {
  const p = [[0, -0.3], [1.75, -0.3], [1.8, -0.24], [2.3, -0.13], [2.95, 0.14], [3.36, 0.4], [PLATO, 0.475], [PLATO + 0.005, 0.5], [PLATO - 0.02, 0.515]];
  for (let r = 3.4; r > 0.2; r -= 0.1) p.push([r, alto(r) + (r > 3.38 ? 0.01 : 0)]);
  p.push([0, 0.1]);
  return pieza(new LatheGeometry(v2(p), seg), (x, y, z) => { const r = Math.hypot(x, z); return mezcla('#B9A48C', '#F6F1E8', suave(2.1, 2.75, r) * (0.35 + 0.65 * contacto(x, z))); });
}
/* filos de oro sobre la porcelana */
export function oro(seg) {
  const aro = (a, b, e) => { const q = []; for (let i = 0; i <= 3; i++) { const r = a + (b - a) * i / 3; q.push([r, alto(r) + e]); } return pieza(new LatheGeometry(v2(q.reverse()), seg), '#D9A441'); };
  const borde = [[3.39, 0.512], [3.42, 0.53], [3.455, 0.525], [3.468, 0.5], [3.46, 0.47]].reverse();
  return unir([pieza(new LatheGeometry(v2(borde), seg), '#D9A441'), aro(2.86, 2.885, 0.008)]);
}
export function arena(poco) {
  const g = malla2(poco ? 40 : 64, poco ? 72 : 120, (u, v) => {
    const a = -v * Math.PI * 2, k = 1 + 0.03 * Math.sin(a * 3 + 1) + 0.018 * Math.sin(a * 7) + 0.008 * Math.sin(a * 19), r = ARENA * u * k, x = Math.cos(a) * r, z = Math.sin(a) * r;
    return [x, 0.1 + 0.3 * Math.pow(Math.max(0, 1 - u * u), 0.8) + 0.013 * ruido(x * 3, 1, z * 3) * (1 - u) + (u > 0.99 ? -0.02 : 0), z];
  });
  return pieza(g, (x, y, z) => mezcla('#4A3527', mezcla('#B98F5F', '#D8B584', 0.5 + 0.35 * ruido(x * 2, 3, z * 2) + entre(-0.22, 0.22)), contacto(x, z)));
}

/* hoja de plátano bajo el pescado, calcada sobre el suelo */
export function hojaPlatano() {
  const L = 2.12, A = 0.7, giro = -0.13, cx = 0.12, cz = 1.42, c = Math.cos(giro), s = Math.sin(giro);
  const g = malla2(96, 14, (u, v) => {
    const t = u * 2 - 1, w = v * 2 - 1, an = A * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.6)), 0.62) * (1 + 0.05 * Math.sin(t * 13) * Math.abs(w));
    const lx = t * L + 0.1 * Math.abs(w), lz = an * w, x = cx + lx * c - lz * s, z = cz + lx * s + lz * c;
    return [x, suelo(x, z) + 0.035 + 0.05 * Math.abs(w) ** 1.5 + 0.007 * Math.sin((t * L - Math.abs(w) * 0.3) * 42) + 0.05 * Math.sin(t * 5 + w * 2) * w * w, z];
  });
  return pieza(g, (x, y, z) => {
    const lx = (x - cx) * c + (z - cz) * s, lz = -(x - cx) * s + (z - cz) * c, n = Math.sin((lx - Math.abs(lz) * 0.4) * 42);
    return Math.abs(lz) < 0.06 ? '#7E9A4C' : mezcla('#0A3318', '#1E6A34', 0.5 + 0.28 * n + 0.3 * ruido(x, 2, z));
  });
}

/* ---------- palmera: cada hoja con sus folíolos ---------- */
function fronda(L, a0, caida, col, n) {
  const pos = [], cols = [], eje = [], pasos = 24; let x = 0, y = 0;
  const tri = (a, b, c, k) => { pos.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) cols.push(k.r, k.g, k.b); };
  for (let i = 0; i <= pasos; i++) { const u = i / pasos, t = a0 - caida * Math.pow(u, 1.25); eje.push([x, y, t]); x += Math.cos(t) * L / pasos; y += Math.sin(t) * L / pasos; }
  const en = (u) => { const f = lim(u) * pasos, i = Math.min(pasos - 1, Math.floor(f)), k = f - i; return [0, 1, 2].map((j) => eje[i][j] + (eje[i + 1][j] - eje[i][j]) * k); };
  const nervio = mezcla('#8C8A45', '#5E6B2E', 0.4);
  for (let i = 0; i < pasos; i++) {
    const a = eje[i], b = eje[i + 1], ra = 0.024 * (1 - i / pasos) + 0.003, rb = 0.024 * (1 - (i + 1) / pasos) + 0.003;
    for (const s of [-1, 1]) { tri([a[0], a[1] + ra, 0], [b[0], b[1] + rb, 0], [a[0], a[1], s * ra], nervio); tri([b[0], b[1] + rb, 0], [b[0], b[1], s * rb], [a[0], a[1], s * ra], nervio); }
  }
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const u = 0.13 + 0.86 * (i + (s > 0 ? 0.5 : 0)) / n, [px, py, t] = en(u), l = L * 0.36 * Math.pow(Math.sin(Math.PI * (0.13 + 0.8 * u)), 0.7) * entre(0.86, 1.1), w = 0.019 + 0.017 * Math.sin(Math.PI * u);
    const ad = 0.5 + 0.55 * u + entre(-0.07, 0.07), cae = 0.3 + entre(0, 0.35), dx = Math.cos(t), dy = Math.sin(t);
    const P = (k, lado) => { const f = l * k * ad, z = s * l * k * 0.8; return [px + dx * f + dx * w * lado, py + dy * f + dy * w * lado + l * (0.16 * k - cae * k * k), z]; };
    const c1 = mezcla(col, '#7E8C3C', entre(0, 0.35)), c2 = mezcla(col, '#0C2413', 0.25);
    tri(P(0, -0.5), P(0, 0.5), P(0.5, 1), c2); tri(P(0, -0.5), P(0.5, 1), P(0.5, -1), c2); tri(P(0.5, -1), P(0.5, 1), P(1, 0), c1);
  }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); g.setAttribute('color', new Float32BufferAttribute(cols, 3)); return g;
}
export function palmera(pts, R, L, poco) {
  const c = new CatmullRomCurve3(pts.map((p) => new Vector3(...p))), n = 90, m = 12, q = new Vector3();
  const tronco = pieza(malla2(n, m, (u, v) => {
    c.getPoint(u, q); const a = v * Math.PI * 2, an = (u * 26) % 1, r = R * (1 - 0.42 * u + 0.55 * Math.exp(-u * 16)) * (1.03 - 0.09 * an);
    return [q.x + Math.cos(a) * r, q.y, q.z + Math.sin(a) * r];
  }), (x, y, z) => mezcla('#4B3A2E', '#8F7760', 0.5 + 0.5 * ruido(x * 6, y * 9, z * 6)));
  const punta = c.getPoint(1), l = [], nh = poco ? 15 : 19;
  for (let i = 0; i < nh; i++) {
    const k = i / (nh - 1), a = i * 2.39996, viejo = k < 0.16;
    l.push(mover(fronda(L * entre(0.88, 1.06) * (k > 0.85 ? 0.8 : 1), -0.15 + k * 1.25, 1.35 + (1 - k) * 0.55, viejo ? '#6F6432' : mezcla('#1D4A26', '#33692F', k), poco ? 22 : 32), { r: [0, a, 0], p: [0, 0.02 + k * 0.05, 0] }));
  }
  for (let i = 0; i < 5; i++) { const a = i * 1.3; l.push(pieza(new SphereGeometry(0.095, 12, 9), '#5B4526', { p: [Math.cos(a) * 0.13, -0.09 - 0.05 * (i % 2), Math.sin(a) * 0.13], s: [1, 1.18, 1] })); }
  return { tronco, copa: unir(l), punta };
}

/* ---------- casita limonense: madera pintada, zinc y luz adentro ---------- */
export function casita() {
  const l = [], luz = [], W = 1.4, D = 1.0, y0 = 0.5, z = D / 2, PARED = '#2C5E63', PARED2 = '#34696D', MARCO = '#E8DEC9', PISO = '#7A5638', TECHO = '#7C3A2B';
  for (const x of [-0.6, 0, 0.6]) for (const zz of [-0.4, 0.4, 0.86]) l.push(pieza(new CylinderGeometry(0.032, 0.036, 0.62, 8), '#3E2A1D', { p: [x, 0.18, zz] }));
  l.push(pieza(caja(W + 0.14, 0.055, D + 0.56), PISO, { p: [0, y0, 0.22] }));
  const nt = 13, ht = 0.84 / nt;
  for (let i = 0; i < nt; i++) l.push(pieza(caja(W, ht * 1.05, D, 0.01), i % 2 ? PARED : PARED2, { p: [0, y0 + 0.03 + (i + 0.5) * ht, 0], s: [1 - 0.004 * (i % 2), 1, 1 - 0.006 * (i % 2)] }));
  const yt = y0 + 0.87, P = 0.62;
  l.push(pieza(extruir(forma([[-W / 2, 0], [W / 2, 0], [0, P - 0.05]]), D - 0.02, 0), PARED, { p: [0, yt, -D / 2 + 0.01] }));
  for (const s of [-1, 1]) l.push(pieza(caja(0.045, 0.86, 0.045), MARCO, { p: [s * W / 2, y0 + 0.45, z] }));
  /* celosía de ventilación en el tímpano, con luz detrás */
  luz.push(pieza(extruir(forma([[-0.17, 0], [0.17, 0], [0, 0.16]]), 0.01, 0), '#FFB866', { p: [0, yt + 0.16, z] }));
  for (let i = 0; i < 6; i++) { const h = 0.17 - Math.abs(i - 2.5) * 0.05; l.push(pieza(caja(0.012, h, 0.02, 0.004), MARCO, { p: [(i - 2.5) * 0.06, yt + 0.16 + h / 2, z + 0.015] })); }
  l.push(pieza(caja(0.42, 0.022, 0.03, 0.006), MARCO, { p: [0, yt + 0.15, z + 0.015] }));
  /* techo de zinc */
  const F = D + 0.34, lam = (largo) => {
    const ar = [], ab = [], n = 84; for (let i = 0; i <= n; i++) { const x = i / n * F, y = 0.011 * Math.cos(i / n * Math.PI * 2 * 21); ar.push([x, y + 0.014]); ab.push([x, y - 0.008]); }
    return extruir(forma([...ab, ...ar.reverse()]), largo, 0);
  };
  const an = Math.atan2(P, W / 2), hip = Math.hypot(P, W / 2) + 0.2;
  const oxido = (x, y, zz) => mezcla(TECHO, '#A2583A', 0.35 + 0.5 * ruido(x * 2.5, y * 2, zz * 3));
  for (const s of [-1, 1]) {
    const m = lam(hip); m.translate(-F / 2, 0, 0); m.rotateY(s > 0 ? Math.PI / 2 : -Math.PI / 2); m.rotateZ(-s * an); l.push(pieza(m, oxido, { p: [0, yt + P, 0] }));
    l.push(pieza(caja(hip, 0.06, 0.022, 0.005), MARCO, { p: [s * Math.cos(an) * hip / 2, yt + P - Math.sin(an) * hip / 2 - 0.025, F / 2 - 0.005], r: [0, 0, -s * an] }));
  }
  l.push(pieza(new CylinderGeometry(0.03, 0.03, F + 0.02, 10), TECHO, { p: [0, yt + P + 0.01, 0], r: [Math.PI / 2, 0, 0] }));
  /* puerta y ventanas encendidas */
  l.push(pieza(caja(0.33, 0.68, 0.04), MARCO, { p: [0, y0 + 0.36, z + 0.005] }));
  luz.push(pieza(caja(0.25, 0.6, 0.05, 0.004), (x, y) => mezcla('#C9702A', '#FFC27A', y + 0.6), { p: [0, y0 + 0.33, z + 0.006] }));
  l.push(pieza(caja(0.125, 0.6, 0.02, 0.004), '#5B3A24', { p: [-0.17, y0 + 0.33, z + 0.075], r: [0, -1.15, 0] }));
  const vent = (p, ry) => {
    const q = [pieza(caja(0.27, 0.36, 0.035), MARCO)], g = mover(pieza(caja(0.21, 0.3, 0.045, 0.004), (x, y) => mezcla('#D9822F', '#FFCB86', y * 3 + 0.5)), { p, r: [0, ry, 0] });
    q.push(pieza(caja(0.014, 0.3, 0.056, 0.004), MARCO), pieza(caja(0.21, 0.014, 0.056, 0.004), MARCO), pieza(caja(0.32, 0.022, 0.07, 0.006), MARCO, { p: [0, -0.19, 0.01] }));
    for (const s of [-1, 1]) { q.push(pieza(caja(0.105, 0.35, 0.022, 0.005), '#6B4329', { p: [s * 0.19, 0, 0.018] })); for (let i = 0; i < 7; i++) q.push(pieza(caja(0.08, 0.012, 0.016, 0.003), '#8A5A38', { p: [s * 0.19, -0.13 + i * 0.043, 0.032], r: [0.4, 0, 0] })); }
    luz.push(g); return mover(unir(q), { p, r: [0, ry, 0] });
  };
  const yv = y0 + 0.47; l.push(vent([-0.45, yv, z], 0), vent([0.45, yv, z], 0), vent([W / 2, yv, 0], Math.PI / 2), vent([-W / 2, yv, 0], -Math.PI / 2), vent([0, yv, -z], Math.PI));
  /* corredor */
  const az = lam(0.62); az.translate(-F / 2, 0, 0); mover(az, { s: [(W + 0.24) / F, 1, 1] });
  l.push(pieza(az, oxido, { p: [0, yt - 0.02, z - 0.02], r: [0.3, 0, 0] }));
  for (const x of [-0.68, -0.23, 0.23, 0.68]) l.push(pieza(caja(0.032, 0.72, 0.032, 0.006), MARCO, { p: [x, y0 + 0.36, z + 0.45] }));
  l.push(pieza(caja(W + 0.02, 0.04, 0.03, 0.006), MARCO, { p: [0, y0 + 0.71, z + 0.45] }));
  for (const s of [-1, 1]) {
    l.push(pieza(caja(0.45, 0.022, 0.03, 0.006), MARCO, { p: [s * 0.455, y0 + 0.27, z + 0.45] }), pieza(caja(0.45, 0.016, 0.02, 0.005), MARCO, { p: [s * 0.455, y0 + 0.07, z + 0.45] }));
    for (let i = 0; i < 8; i++) l.push(pieza(caja(0.013, 0.2, 0.013, 0.003), MARCO, { p: [s * (0.27 + i * 0.053), y0 + 0.17, z + 0.45] }));
  }
  for (let i = 0; i < 4; i++) l.push(pieza(caja(0.4, 0.028, 0.1, 0.006), PISO, { p: [0, y0 - 0.06 - i * 0.075, z + 0.56 + i * 0.07] }));
  return { casa: unir(l), luz: unir(luz) };
}
