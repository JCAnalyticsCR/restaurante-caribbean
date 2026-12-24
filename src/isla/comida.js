/* Rice and beans, pargo entero, patacones, limón, pipa y chile panameño */
import {
  Vector3, Quaternion, Euler, Object3D, Color, Group, Mesh, InstancedMesh, CanvasTexture, SRGBColorSpace, CapsuleGeometry, SphereGeometry,
  LatheGeometry, CylinderGeometry, TorusGeometry, ConeGeometry, TubeGeometry, CatmullRomCurve3, Shape, DoubleSide
} from 'three';
import { azar, entre, ruido, lim, suave, mezcla, pieza, mover, unir, v2, extruir, deformar, malla2 } from './util.js';
import { material } from './mar.js';

/* ---------- rice and beans, montado como cerro ---------- */
const CERRO = { r: 1.55, h: 1.72 };
const perfil = (k) => Math.pow(Math.max(0, 1 - Math.pow(k, 1.75)), 0.95);
const bulto = (a, k) => 1 + (0.05 * Math.sin(a * 2 + 0.6) + 0.035 * Math.sin(a * 5 + 2)) * Math.sin(Math.PI * k);
export function cerro(poco) {
  const g = new Group(), pt = (k, a, e = 1) => { const b = bulto(a, k) * e; return [CERRO.r * k * b * Math.cos(a), CERRO.h * perfil(k) * b, CERRO.r * k * b * Math.sin(a)]; };
  const base = new Mesh(pieza(malla2(20, 40, (u, v) => pt(u, -v * Math.PI * 2, 0.985)), '#A07A58'), material({ vertexColors: true, roughness: 0.9 }));
  base.castShadow = base.receiveShadow = true; g.add(base);
  const A = new Vector3(), B = new Vector3(), N = new Vector3(), arr = new Vector3(0, 1, 0), o = new Object3D(), q = new Quaternion(), c = new Color();
  const sembrado = (geo, cant, tonos, hundir, inclina, rug) => {
    const m = new InstancedMesh(geo, material({ roughness: rug }), cant);
    for (let i = 0; i < cant; i++) {
      const k = Math.min(0.99, Math.sqrt((i + 0.5) / cant)), a = -(i * 2.39996 + entre(-0.35, 0.35)), p = pt(k, a);
      A.set(...pt(Math.min(1, k + 0.03), a)).sub(B.set(...pt(Math.max(0, k - 0.03), a))); B.set(...pt(Math.max(0.03, k), a - 0.05)).sub(N.set(...pt(Math.max(0.03, k), a + 0.05))); N.crossVectors(B, A).normalize(); if (N.y < 0) N.negate();
      o.position.set(...p).addScaledVector(N, hundir + entre(-0.012, 0.016));
      o.quaternion.setFromUnitVectors(arr, N).multiply(q.setFromAxisAngle(arr, entre(0, 6.283))); if (inclina) o.quaternion.multiply(q.setFromEuler(new Euler(Math.PI / 2 + entre(-0.5, 0.5), 0, 0)));
      o.scale.setScalar(entre(0.82, 1.15)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(tonos[Math.floor(azar() * tonos.length)]).multiplyScalar(entre(0.82, 1.05)));
    }
    m.receiveShadow = true; g.add(m); return m;
  };
  const grano = new CapsuleGeometry(0.021, 0.115, 1, 5), frijol = new SphereGeometry(0.064, poco ? 9 : 12, poco ? 6 : 8); frijol.scale(1.45, 0.8, 0.9);
  const granos = [sembrado(grano, poco ? 2700 : 4000, ['#E9D3AF', '#DDBE94', '#CDA87C', '#E3C9A2', '#BF9668'], 0.004, true, 0.55), sembrado(frijol, poco ? 95 : 140, ['#3A1214', '#4A1A1A', '#2C0E10', '#55241D'], 0.02, false, 0.32)];
  return { grupo: g, granos };
}

/* ---------- pargo rojo entero ---------- */
const L = 2.75, cx = (u) => L * (u - 0.45);
const tab = (t) => {
  const m = new CatmullRomCurve3(t.map((p) => new Vector3(p[0], p[1], 0)), false, 'centripetal').getPoints(160);
  return (u) => { let a = 0, b = m.length - 1; while (b - a > 1) { const k = (a + b) >> 1; if (m[k].x <= u) a = k; else b = k; } const k = lim((u - m[a].x) / (m[b].x - m[a].x || 1)); return m[a].y + (m[b].y - m[a].y) * k; };
};
const lomo = tab([[0, 0.015], [0.03, 0.085], [0.09, 0.2], [0.17, 0.35], [0.27, 0.46], [0.38, 0.475], [0.52, 0.42], [0.68, 0.29], [0.82, 0.165], [0.91, 0.125], [1, 0.14]]);
const panza = tab([[0, 0.02], [0.03, 0.075], [0.1, 0.17], [0.2, 0.28], [0.32, 0.35], [0.45, 0.35], [0.6, 0.28], [0.74, 0.17], [0.84, 0.115], [0.91, 0.1], [1, 0.12]]);
const ancho = tab([[0, 0.02], [0.04, 0.075], [0.12, 0.155], [0.24, 0.215], [0.36, 0.225], [0.55, 0.17], [0.75, 0.085], [0.9, 0.042], [1, 0.02]]);
const curva = (x) => 0.07 * Math.sin(x * 1.25);
const lado = (u, y, s) => { const m = y > 0 ? lomo(u) : panza(u); return curva(cx(u)) + s * ancho(u) * Math.pow(Math.max(0, 1 - (y / m) ** 2), 0.5); };

function pielPargo() {
  const W = 1024, H = 512, lienzo = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const a = lienzo(), b = lienzo(), k = a.getContext('2d'), r = b.getContext('2d');
  /* cada columna sigue la silueta: y=0 lomo, y=H panza */
  let g = k.createLinearGradient(0, 0, 0, H);
  [[0, '#5E1712'], [0.16, '#8E2A1E'], [0.38, '#B4452F'], [0.58, '#C9694A'], [0.78, '#DDA07C'], [1, '#E6C3A2']].forEach((s) => g.addColorStop(...s)); k.fillStyle = g; k.fillRect(0, 0, W, H);
  r.fillStyle = '#808080'; r.fillRect(0, 0, W, H);
  /* escamas */
  const ex = 19, ey = 17;
  for (let j = -1; j < H / ey + 1; j++) for (let i = Math.floor(W / ex); i > 12; i--) {
    const x = i * ex + (j % 2 ? ex / 2 : 0), y = j * ey, f = suave(0.24, 0.29, x / W);
    if (!f) continue;
    g = r.createRadialGradient(x - 2, y, 1, x, y, 13); g.addColorStop(0, `rgba(225,225,225,${f})`); g.addColorStop(0.75, `rgba(150,150,150,${f * 0.8})`); g.addColorStop(1, 'rgba(40,40,40,0)');
    r.fillStyle = g; r.beginPath(); r.arc(x, y, 12, 0, 7); r.fill();
    r.strokeStyle = `rgba(30,30,30,${0.7 * f})`; r.lineWidth = 2; r.beginPath(); r.arc(x, y, 11, 1.7, 4.6); r.stroke();
    k.strokeStyle = `rgba(66,14,10,${0.34 * f})`; k.lineWidth = 2; k.beginPath(); k.arc(x, y, 11, 1.7, 4.6); k.stroke();
    k.fillStyle = `rgba(255,214,170,${(0.05 + 0.1 * azar()) * f})`; k.beginPath(); k.arc(x - 2, y, 6, 0, 7); k.fill();
  }
  /* dorado de la plancha */
  for (let i = 0; i < 70; i++) { const x = azar() * W, y = azar() * H, R = entre(20, 95), o = azar() < 0.55; g = k.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, o ? 'rgba(70,24,8,.2)' : 'rgba(226,140,60,.17)'); g.addColorStop(1, 'rgba(120,50,20,0)'); k.fillStyle = g; k.fillRect(x - R, y - R, R * 2, R * 2); }
  /* cabeza: agalla, mejilla y boca */
  g = k.createLinearGradient(0, 0, W * 0.25, 0); g.addColorStop(0, 'rgba(74,20,14,.55)'); g.addColorStop(1, 'rgba(120,36,24,0)'); k.fillStyle = g; k.fillRect(0, 0, W * 0.25, H);
  /* trazo suave sin ctx.filter, que Safari no tiene: varias pasadas cada vez más finas */
  const linea = (c, pts, w, col, borr = 0) => { c.save(); c.lineCap = 'round'; const n = borr ? 5 : 1; c.globalAlpha = 1 / Math.sqrt(n); for (let i = 0; i < n; i++) { c.strokeStyle = col; c.lineWidth = w + borr * 2 * (1 - 2 * i / n); if (c.lineWidth < 0.5) c.lineWidth = 0.5; c.beginPath(); c.moveTo(pts[0] * W, pts[1] * H); c.bezierCurveTo(...pts.slice(2).map((v, j) => v * (j % 2 ? H : W))); c.stroke(); } c.restore(); };
  const agalla = [0.205, 0.17, 0.262, 0.36, 0.262, 0.66, 0.19, 0.9], ceja = [0.155, 0.28, 0.19, 0.42, 0.19, 0.62, 0.135, 0.78], boca = [0.0, 0.52, 0.03, 0.55, 0.055, 0.62, 0.078, 0.7];
  linea(k, agalla, 12, 'rgba(52,10,8,.35)', 5); linea(k, agalla, 4, 'rgba(40,8,6,.7)', 1); linea(r, agalla.map((v, i) => (i % 2 ? v : v - 0.013)), 14, 'rgba(230,230,230,.5)', 5); linea(r, agalla, 8, 'rgba(16,16,16,.8)', 2);
  linea(k, ceja, 4, 'rgba(60,14,10,.3)', 2); linea(r, ceja, 6, 'rgba(40,40,40,.5)', 2); linea(k, boca, 5, 'rgba(34,6,6,.9)', 1); linea(r, boca, 8, '#0a0a0a', 2);
  /* cortes al sesgo, tostados en el filo */
  [[0.36, 0.15, 0.7], [0.475, 0.16, 0.7], [0.585, 0.18, 0.68]].forEach(([u, y0, y1]) => {
    const tajo = (c, w0, col, borr) => {
      const x0 = (u + 0.045) * W, x1 = (u - 0.035) * W, a0 = y0 * H, a1 = y1 * H, xm = (x0 + x1) / 2, ym = (a0 + a1) / 2, n = borr ? 6 : 1; c.save(); c.fillStyle = col; c.globalAlpha = 1 / Math.sqrt(n);
      for (let i = 0; i < n; i++) { const w = w0 + borr * 3 * (1 - 2 * i / n); c.beginPath(); c.moveTo(x0, a0); c.quadraticCurveTo(xm + w, ym - w * 0.2, x1, a1); c.quadraticCurveTo(xm - w, ym + w * 0.2, x0, a0); c.fill(); } c.restore();
    };
    tajo(k, 38, 'rgba(58,18,6,.45)', 6); tajo(k, 27, '#6A2C12', 1.5); tajo(k, 17, '#E2BC8C', 1.5); tajo(k, 8, 'rgba(247,228,198,.6)', 1.5);
    tajo(r, 38, 'rgba(216,216,216,.7)', 4); tajo(r, 24, '#080808', 3);
  });
  /* ojo pintado a ras: iris dorado oscuro, pupila grande y un brillo */
  const ox = 0.128 * W, oy = (0.5 - 0.5 * 0.115 / lomo(0.128)) * H, ry = 0.5 * H / lomo(0.128), rx = W / L, ojo = (c, R, col, dx = 0, dy = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(ox + dx * rx, oy + dy * ry, R * rx, R * ry, 0, 0, 7); c.fill(); };
  ojo(k, 0.078, 'rgba(58,14,10,.55)'); ojo(k, 0.066, '#3A130D'); ojo(k, 0.057, '#8A5A1E'); ojo(k, 0.049, '#C08A36'); ojo(k, 0.037, '#4A2A0E'); ojo(k, 0.034, '#070504'); ojo(k, 0.009, 'rgba(255,240,215,.9)', -0.014, -0.016);
  for (let i = 0; i < 6; i++) ojo(r, 0.074 - i * 0.004, `rgb(${40 + i * 24},${40 + i * 24},${40 + i * 24})`); ojo(r, 0.045, '#d0d0d0');
  const color = new CanvasTexture(a), relieve = new CanvasTexture(b); color.colorSpace = SRGBColorSpace; color.anisotropy = relieve.anisotropy = 4; return [color, relieve];
}
function aleta(n, base, punta, c1 = '#6B1D14', c2 = '#A8412A') { /* membrana con radios */
  const g = malla2(n * 2, 4, (u, v) => { const radio = Math.round(u * n * 2) % 2 === 0, a = base(u), b = punta(u), k = v * (radio ? 1 : 0.965); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, (radio ? 0.0022 : -0.0008) * (1 - v * 0.7)]; });
  return pieza(g, (x, y, z) => mezcla(c1, c2, suave(-0.0008, 0.0022, z)));
}
export function pargo() {
  const [map, bumpMap] = pielPargo(), g = new Group(), ang = (v) => -v * Math.PI * 2 + Math.PI / 2;
  const cuerpo = new Mesh(malla2(84, 48, (u, v) => { const s = Math.sin(ang(v)); return [cx(u), (s > 0 ? lomo(u) : panza(u)) * s, ancho(u) * Math.cos(ang(v)) + curva(cx(u))]; }, (u, v) => [u, 0.5 + 0.5 * Math.sin(ang(v))]),
    material({ map, bumpMap, bumpScale: 2.2, roughness: 0.36 }));
  const l = [], X = cx(1) - 0.05, conCurva = (q) => { const p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + curva(p.getX(i))); return q; };
  l.push(conCurva(aleta(26, (u) => [X, 0.13 - 0.25 * u], (u) => { const a = 0.62 - 1.24 * u, d = 0.42 + 0.26 * Math.pow(Math.abs(u * 2 - 1), 1.6); return [X + Math.cos(a) * d, Math.sin(a) * d * 1.02]; })));
  l.push(conCurva(aleta(34, (u) => { const k = 0.27 + 0.5 * u; return [cx(k), lomo(k) - 0.015]; }, (u) => { const k = 0.27 + 0.5 * u, h = 0.02 + (u < 0.6 ? 0.175 * Math.pow(Math.sin(Math.PI * Math.min(1, u / 0.6 * 0.78 + 0.06)), 0.8) : 0) + (u >= 0.6 ? 0.11 + 0.035 * Math.sin(Math.PI * (u - 0.6) / 0.4) : 0) * (1 - 0.5 * Math.pow((u - 0.6) / 0.4, 4)); return [cx(k) + 0.06 + 0.13 * u, lomo(k) + h * 0.92]; })));
  l.push(conCurva(aleta(14, (u) => { const k = 0.62 + 0.15 * u; return [cx(k), -panza(k) + 0.015]; }, (u) => { const k = 0.62 + 0.15 * u; return [cx(k) + 0.13, -panza(k) - 0.17 + 0.11 * u]; })));
  for (const s of [1, -1]) {
    l.push(mover(aleta(13, (u) => [0, 0.045 - 0.09 * u], (u) => { const a = 0.32 - 0.75 * u; return [Math.cos(a) * (0.44 - 0.17 * u), Math.sin(a) * 0.36]; }, '#9A3A24', '#DE8A5C'), { p: [cx(0.275), -0.085, lado(0.275, -0.085, s) + s * 0.004], r: [0, -s * 0.2, -0.25] }));
  }
  const det = new Mesh(unir(l), material({ vertexColors: true, roughness: 0.42, side: DoubleSide, transparent: true, opacity: 0.86 }));
  for (const m of [cuerpo, det]) { m.castShadow = m.receiveShadow = true; g.add(m); }
  return g;
}

/* ---------- patacones ---------- */
function patacon(R, k) {
  const p = [[0, 0], [R * 0.8, 0], [R * 0.97, 0.025], [R, 0.07], [R * 0.96, 0.115], [R * 0.86, 0.13]];
  for (let r = 0.8; r > 0.02; r -= 0.055) p.push([R * r, 0.125]); p.push([0, 0.125]);
  const g = deformar(new LatheGeometry(v2(p), 80), (v) => {
    const a = Math.atan2(v.z, v.x), r = Math.hypot(v.x, v.z) / R, q = 1 + r * (0.05 * Math.sin(a * 2 + k) + 0.028 * Math.sin(a * 3 + k * 2) + 0.012 * Math.sin(a * 8 + k * 5)); v.x *= q; v.z *= q;
    if (v.y > 0.1) v.y += 0.018 * ruido(v.x * 7 + k, k, v.z * 7) + 0.007 * ruido(v.x * 23, k, v.z * 21) - 0.03 * (1 - r);
  });
  return pieza(g, (x, y, z) => { const r = Math.hypot(x, z) / R, n = ruido(x * 6 + k * 3, 1, z * 6) * 0.6 + ruido(x * 19, k, z * 17) * 0.4; return y < 0.06 ? '#8A5316' : mezcla(mezcla('#EDBE4E', '#D79A2C', 0.5 + n), '#8F5416', suave(0.82, 1.04, r) * 0.8 + suave(0.4, 0.9, n) * 0.5); });
}
export const patacones = () => unir([mover(patacon(0.5, 1), { p: [0, 0, 0], r: [0.02, 0, 0.04] }), mover(patacon(0.48, 2.4), { p: [0.2, 0.125, -0.12], r: [0.05, 1, -0.09] }), mover(patacon(0.49, 4), { p: [-0.02, 0.24, 0.02], r: [0.1, 0.2, 0.1] })]);

/* ---------- limón ---------- */
export function limon(R, media) {
  const an = media ? Math.PI : Math.PI * 2, l = [], G = 0.11;
  const sec = (r) => { const s = new Shape(); s.absarc(0, 0, r, 0, an); s.closePath(); return s; };
  const capa = (r, t, col, b) => l.push(pieza(extruir(sec(r - b), t - b * 2, b, 3, 36), col, { p: [0, 0, -t / 2 + b] }));
  capa(R, G, '#3F6B22', 0.03); capa(R * 0.945, G + 0.008, '#E4E6BC', 0.005);
  const n = media ? 5 : 10, r0 = R * 0.07, r1 = R * 0.83;
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) / n * an, h = an / n / 2 * 0.91, s = new Shape(), P = (q, r) => [Math.cos(q) * r, Math.sin(q) * r];
    s.moveTo(...P(a, r0)); s.lineTo(...P(a - h * 0.93, r1 * 0.93)); s.quadraticCurveTo(...P(a - h * 0.95, r1), ...P(a - h * 0.7, r1)); s.quadraticCurveTo(...P(a, r1 * 1.05), ...P(a + h * 0.7, r1)); s.quadraticCurveTo(...P(a + h * 0.95, r1), ...P(a + h * 0.93, r1 * 0.93)); s.closePath();
    l.push(pieza(extruir(s, G - 0.008, 0.012, 2, 6), (x, y) => mezcla('#C6D268', '#8FAE36', Math.hypot(x, y) / R + 0.25 * ruido(x * 30, y * 30, i)), { p: [0, 0, -G / 2 + 0.004] }));
  }
  return unir(l);
}

/* ---------- pipa: coco verde cortado, con pajilla ---------- */
export function pipa() {
  const l = [], c = new CatmullRomCurve3([[0, 0], [0.3, 0.015], [0.5, 0.14], [0.6, 0.38], [0.58, 0.62], [0.48, 0.83], [0.4, 0.93]].map((p) => new Vector3(p[0], p[1], 0))).getPoints(26).map((p) => [Math.max(0, p.x), p.y]);
  l.push(pieza(deformar(new LatheGeometry(v2(c), 56), (v) => { const a = Math.atan2(v.z, v.x), k = 1 + 0.028 * Math.cos(a * 3) + 0.006 * ruido(v.x * 9, v.y * 9, v.z * 9); v.x *= k; v.z *= k; }), (x, y, z) => mezcla('#40602A', '#7F9445', 0.45 + 0.35 * ruido(x * 3, y * 1.5, z * 3) + 0.2 * y)));
  l.push(pieza(new CylinderGeometry(0.255, 0.415, 0.2, 11, 1), (x, y) => mezcla('#CDB489', '#F1E6CB', y * 5 + 0.5), { p: [0, 1.01, 0], plano: true }));
  l.push(pieza(new TorusGeometry(0.178, 0.022, 8, 32), '#FBF6E9', { p: [0, 1.112, 0], r: [Math.PI / 2, 0, 0] }), pieza(new CylinderGeometry(0.17, 0.17, 0.01, 28), '#8FA39A', { p: [0, 1.105, 0] }));
  const d = new Vector3(0.34, 1, -0.05).normalize(), e = new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d)), m = d.clone().multiplyScalar(0.3).add(new Vector3(0.02, 1.05, 0));
  l.push(pieza(new CylinderGeometry(0.022, 0.022, 0.72, 12), '#B8874C', { p: m.toArray(), r: [e.x, e.y, e.z] }));
  return unir(l);
}

/* ---------- chile panameño ---------- */
export function chile(col, col2) {
  const cc = new CatmullRomCurve3([[0, 0], [0.05, 0.015], [0.15, 0.11], [0.27, 0.26], [0.33, 0.41], [0.3, 0.54], [0.18, 0.61], [0.07, 0.585], [0, 0.57]].map((q) => new Vector3(q[0], q[1], 0))).getPoints(30).map((q) => [Math.max(0, q.x), q.y]);
  const g = deformar(new LatheGeometry(v2(cc), 60), (v) => { const a = Math.atan2(v.z, v.x), k = 1 + 0.2 * Math.cos(a * 4 + 0.5 * Math.sin(v.y * 5)) * Math.sin(Math.min(1, v.y / 0.6) * Math.PI * 0.85) + 0.05 * Math.sin(v.y * 15 + a * 2); v.x *= k; v.z *= k; });
  return unir([pieza(g, (x, y, z) => mezcla(col, col2, 0.4 + 0.6 * ruido(x * 3, y * 3, z * 3))), pieza(new ConeGeometry(0.1, 0.05, 9), '#4C6A2A', { p: [0, 0.6, 0] }), pieza(new TubeGeometry(new CatmullRomCurve3([new Vector3(0, 0.58, 0), new Vector3(0.01, 0.7, 0), new Vector3(0.07, 0.82, 0.02)]), 10, 0.021, 8), '#5D7A33')]);
}
