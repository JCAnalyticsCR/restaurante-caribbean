import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, Object3D, Color, Vector2, Vector3, Matrix4,
  Quaternion, Euler, BufferGeometry, Float32BufferAttribute, PlaneGeometry, SphereGeometry, CylinderGeometry, ConeGeometry,
  CircleGeometry, CapsuleGeometry, TorusGeometry, LatheGeometry, TubeGeometry, ExtrudeGeometry, Shape, ShapePath,
  CatmullRomCurve3, MeshStandardMaterial, MeshBasicMaterial, DirectionalLight, HemisphereLight, PMREMGenerator,
  PCFShadowMap, NoToneMapping, SRGBColorSpace, DoubleSide, Raycaster
} from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import LETRAS from './letras.json';

const C = { celeste: '#25A9E0', coral: '#EB4B35', coralO: '#C8321E', naranja: '#F58A33', amarillo: '#FFC814', cafe: '#3A2114',
  noche: '#262262', blanco: '#FFFFFF', hoja: '#1E9E5A', hojaO: '#137A45', lima: '#B9DC4B', cascara: '#4CAF3A', arena: '#FFDD93' };

/* ---------- azar repetible: la isla sale igual siempre ---------- */
let semilla = 7;
const azar = () => { semilla = (semilla * 16807) % 2147483647; return (semilla - 1) / 2147483646; };
const entre = (a, b) => a + (b - a) * azar();
const ruido = (x, y, z) => Math.sin(x * 2.3 + z * 1.7) * 0.5 + Math.sin(y * 3.1 - x * 1.9 + 2) * 0.3 + Math.sin(z * 4.3 + y * 2.2 + x) * 0.2;

/* ---------- piezas: cada modelo es una sola malla con color por vértice ---------- */
const _c = new Color();
function pieza(g, color, o = {}) {
  let q = g.index ? g.toNonIndexed() : g;
  if (o.plano) q.computeVertexNormals();
  const n = q.attributes.position.count, a = new Float32Array(n * 3), p = q.attributes.position;
  for (let i = 0; i < n; i++) {
    _c.set(typeof color === 'function' ? color(p.getX(i), p.getY(i), p.getZ(i), i) : color);
    a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b;
  }
  const r = new BufferGeometry();
  r.setAttribute('position', p); r.setAttribute('normal', q.attributes.normal); r.setAttribute('color', new Float32BufferAttribute(a, 3));
  return mover(r, o);
}
function mover(g, o) {
  const s = o.s === undefined ? [1, 1, 1] : Array.isArray(o.s) ? o.s : [o.s, o.s, o.s];
  g.applyMatrix4(new Matrix4().compose(new Vector3(...(o.p || [0, 0, 0])), new Quaternion().setFromEuler(new Euler(...(o.r || [0, 0, 0]))), new Vector3(...s)));
  return g;
}
const unir = (l) => mergeGeometries(l.flat(9), false);
const caja = (w, h, d, r = 0.03) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const v2 = (l) => l.map((p) => new Vector2(p[0], p[1]));
function forma(pts) { const s = new Shape(); pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]))); s.closePath(); return s; }
const extruir = (s, d, b = 0.02, seg = 2, curva = 10) => new ExtrudeGeometry(s, { depth: d, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: seg, curveSegments: curva });
function deformar(g, f) {
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  const q = mergeVertices(g, 1e-4), p = q.attributes.position, v = new Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v); p.setXYZ(i, v.x, v.y, v.z); }
  q.computeVertexNormals(); return q;
}

/* ---------- plato ---------- */
const PLATO = 3.45;
const alto = (r) => 0.1 + 0.36 * Math.pow(Math.max(0, (r - 1.9) / (PLATO - 1.9)), 1.5);
function plato(seg) {
  const p = [[0, -0.34], [1.7, -0.34], [1.78, -0.3], [2.3, -0.2], [3.0, 0.08], [3.38, 0.34], [3.47, 0.42], [3.46, 0.48], [3.4, 0.5]];
  for (let r = 3.32; r > 0; r -= 0.18) p.push([r, alto(r)]);
  p.push([0, 0.1]);
  const aro = (a, b, col) => {
    const q = []; for (let i = 0; i <= 5; i++) { const r = a + (b - a) * i / 5; q.push([r, alto(r) + 0.012]); }
    return pieza(new LatheGeometry(v2(q.reverse()), seg), col);
  };
  return unir([pieza(new LatheGeometry(v2(p), seg), '#FFFFFF'), aro(2.98, 3.22, C.coral), aro(2.8, 2.88, C.celeste)]);
}
const ALTURA_ARENA = (x, z) => { const r = Math.hypot(x * 0.95, z) / 2.55; return 0.1 + 0.34 * Math.pow(Math.max(0, 1 - r * r), 0.7); };
function arena(seg) {
  const p = []; for (let i = 0; i <= 14; i++) { const r = 2.55 * (1 - i / 14); p.push([r, 0.1 + 0.34 * Math.pow(Math.max(0, 1 - (r / 2.55) ** 2), 0.7)]); }
  return pieza(deformar(new LatheGeometry(v2(p), seg), (v) => { const a = Math.atan2(v.z, v.x), k = 1 + 0.035 * Math.sin(a * 3 + 1) + 0.02 * Math.sin(a * 7); v.x *= k; v.z *= k; }), C.arena);
}

/* ---------- cerro de rice and beans ---------- */
const CERRO = { x: -0.15, z: -0.75, r: 1.5, h: 1.95 };
const perfil = (k) => Math.pow(Math.max(0, 1 - Math.pow(k, 1.9)), 0.85);
function cerro(mat, poco) {
  const g = new Group(), pts = [];
  for (let i = 0; i <= 16; i++) { const k = 1 - i / 16; pts.push([CERRO.r * k * 0.97, CERRO.h * perfil(k) * 0.97]); }
  const base = new Mesh(pieza(new LatheGeometry(v2(pts), 32), '#8C5140'), mat);
  const n = poco ? 620 : 1150, nf = poco ? 70 : 125;
  const mk = (geo, cant, cols, hundir, acostado) => {
    const m = new InstancedMesh(geo, new MeshStandardMaterial({ roughness: 0.5, envMapIntensity: 0.6 }), cant), o = new Object3D(), nn = new Vector3(), arr = new Vector3(0, 1, 0), q = new Quaternion();
    for (let i = 0; i < cant; i++) {
      const k = Math.sqrt((i + 0.5) / cant), a = i * 2.39996 + entre(-0.3, 0.3), r = CERRO.r * k;
      const y = CERRO.h * perfil(k), dy = (CERRO.h * perfil(Math.min(1, k + 0.02)) - CERRO.h * perfil(Math.max(0, k - 0.02))) / (CERRO.r * 0.04);
      nn.set(-dy * Math.cos(a), 1, -dy * Math.sin(a)).normalize();
      o.position.set(r * Math.cos(a), y, r * Math.sin(a)).addScaledVector(nn, hundir);
      o.quaternion.setFromUnitVectors(arr, nn); q.setFromEuler(new Euler(Math.PI / 2 + entre(-0.35, 0.35), 0, 0)); 
      const giro = new Quaternion().setFromAxisAngle(arr, entre(0, 6.28)); o.quaternion.multiply(giro); if (acostado) o.quaternion.multiply(q);
      o.scale.setScalar(entre(0.85, 1.2)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, _c.set(cols[Math.floor(azar() * cols.length)]));
    }
    m.castShadow = false; m.receiveShadow = true; return m;
  };
  const grano = new CapsuleGeometry(0.047, 0.13, 2, poco ? 5 : 7), frijol = new SphereGeometry(0.105, 12, 9); frijol.scale(1.35, 0.75, 0.85);
  g.add(base, mk(grano, n, ['#F3DFC6', '#E6C3A4', '#D8A98A', '#EFD2B4'], 0.012, true), mk(frijol, nf, ['#5B1A1E', '#6E2323', '#471418'], 0.05, false));
  base.castShadow = base.receiveShadow = true;
  return g;
}

/* ---------- palmera ---------- */
function tronco() {
  const c = new CatmullRomCurve3([[0, 0, 0], [-0.12, 0.9, 0], [-0.42, 1.9, 0.02], [-0.98, 2.95, 0.05]].map((p) => new Vector3(...p)));
  const l = [], n = 13, up = new Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) {
    const a = c.getPointAt(i / n), b = c.getPointAt((i + 1) / n), m = a.clone().add(b).multiplyScalar(0.5), h = a.distanceTo(b), k = i / n;
    const g = new CylinderGeometry(0.2 - k * 0.075, 0.155 - k * 0.06, h * 1.04, 14, 1);
    const e = new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize()));
    l.push(pieza(g, i % 2 ? '#A8683A' : '#C98249', { p: m.toArray(), r: [e.x, e.y, e.z] }));
  }
  return { g: unir(l), punta: c.getPointAt(1) };
}
function hoja(L, col) {
  const n = 9, arriba = [], abajo = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, w = 0.36 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.97)), 0.95) + 0.015;
    const x = u * L;
    if (i < n) { arriba.push([x, w * 0.42 + 0.03], [x + L / n * 0.95, w + 0.02]); abajo.push([x, -w * 0.42 - 0.03], [x + L / n * 0.95, -w - 0.02]); }
  }
  const g = extruir(forma([[0, -0.05], ...abajo, [L * 1.06, 0], ...arriba.reverse(), [0, 0.05]]), 0.035, 0.012, 1);
  const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = x / L;
    p.setXYZ(i, L * (t - 0.1 * t * t * t), 0.7 * t - 1.12 * t * t - Math.abs(y) * 0.45 + z, y);
  }
  q.computeVertexNormals();
  return pieza(q, (x, y, z) => (Math.abs(z) < 0.045 ? '#8FD15A' : col));
}
function copa() {
  const l = [];
  for (let i = 0; i < 9; i++) l.push(mover(hoja(entre(1.75, 2.05), i % 2 ? C.hoja : C.hojaO), { r: [0, i / 9 * Math.PI * 2 + 0.2, 0], p: [0, i % 2 ? 0.07 : 0, 0] }));
  for (let i = 0; i < 4; i++) l.push(mover(hoja(1.05, '#36B96C'), { r: [0, i / 4 * Math.PI * 2 + 0.6, 0.35], p: [0, 0.1, 0] }));
  [[0.2, -0.14, 0.12], [-0.12, -0.17, 0.2], [0.02, -0.15, -0.2], [-0.22, -0.13, -0.05]].forEach((p) => l.push(pieza(new SphereGeometry(0.17, 16, 12), '#7A4523', { p })));
  return unir(l);
}

/* ---------- casita limonense de madera, sobre pilotes ---------- */
function casita() {
  const l = [], W = 1.35, D = 1.05, y0 = 0.42;
  for (const x of [-0.58, 0, 0.58]) for (const z of [-0.42, 0.42, 0.86]) l.push(pieza(new CylinderGeometry(0.05, 0.06, 0.6, 10), C.cafe, { p: [x, 0.13, z] }));
  l.push(pieza(caja(W + 0.16, 0.09, D + 0.62, 0.03), '#F9E3BC', { p: [0, y0, 0.22] }));
  for (let i = 0; i < 7; i++) l.push(pieza(caja(W, 0.128, D, 0.028), i % 2 ? '#25A9E0' : '#38B6EA', { p: [0, y0 + 0.11 + i * 0.12, 0] }));
  const yt = y0 + 0.05 + 7 * 0.12;
  l.push(pieza(extruir(forma([[-W / 2 + 0.02, 0], [W / 2 - 0.02, 0], [0, 0.55]]), D - 0.06, 0.02), '#38B6EA', { p: [0, yt, -D / 2 + 0.03] }));
  l.push(pieza(new CylinderGeometry(0.1, 0.1, 0.05, 20), C.blanco, { p: [0, yt + 0.2, D / 2 + 0.02], r: [Math.PI / 2, 0, 0] }), pieza(new CylinderGeometry(0.065, 0.065, 0.07, 20), C.noche, { p: [0, yt + 0.2, D / 2 + 0.02], r: [Math.PI / 2, 0, 0] }));
  /* techo de zinc: lámina ondulada */
  const lam = (largo) => {
    const arr = [], ab = [], n = 48, F = D + 0.34;
    for (let i = 0; i <= n; i++) { const x = i / n * F, y = 0.024 * Math.cos(i / n * Math.PI * 2 * 9); arr.push([x, y + 0.03]); ab.push([x, y - 0.012]); }
    return extruir(forma([...ab, ...arr.reverse()]), largo, 0);
  };
  const an = Math.atan2(0.6, W / 2 + 0.02), hip = Math.hypot(0.62, W / 2 + 0.05) + 0.16;
  for (const s of [-1, 1]) {
    const m = lam(hip); m.translate(-(D + 0.34) / 2, 0, 0); m.rotateY(s > 0 ? Math.PI / 2 : -Math.PI / 2); m.rotateZ(-s * an);
    l.push(pieza(m, C.coral, { p: [0, yt + 0.635, 0] }));
  }
  l.push(pieza(caja(0.13, 0.07, D + 0.38, 0.03), C.coralO, { p: [0, yt + 0.67, 0] }));
  /* puerta, ventanas y celosías */
  const z = D / 2;
  l.push(pieza(caja(0.38, 0.66, 0.05, 0.02), C.blanco, { p: [0, y0 + 0.38, z + 0.01] }), pieza(caja(0.29, 0.6, 0.06, 0.02), C.amarillo, { p: [0, y0 + 0.35, z + 0.02] }), pieza(new SphereGeometry(0.022, 10, 8), C.cafe, { p: [0.09, y0 + 0.34, z + 0.06] }));
  const vent = (p, ry) => {
    const q = [pieza(caja(0.28, 0.36, 0.05, 0.02), C.blanco), pieza(caja(0.2, 0.28, 0.06, 0.01), C.noche)];
    for (const s of [-1, 1]) { q.push(pieza(caja(0.11, 0.36, 0.045, 0.015), C.amarillo, { p: [s * 0.2, 0, 0.012] })); for (let i = 0; i < 5; i++) q.push(pieza(caja(0.08, 0.018, 0.02, 0.006), C.naranja, { p: [s * 0.2, -0.12 + i * 0.06, 0.04] })); }
    return mover(unir(q), { p, r: [0, ry, 0] });
  };
  l.push(vent([-0.42, y0 + 0.47, z], 0), vent([0.42, y0 + 0.47, z], 0), vent([W / 2, y0 + 0.47, 0], Math.PI / 2), vent([-W / 2, y0 + 0.47, 0], -Math.PI / 2), vent([0, y0 + 0.47, -z], Math.PI));
  /* corredor */
  l.push(pieza(caja(W + 0.2, 0.05, 0.56, 0.02), C.coralO, { p: [0, yt - 0.05, z + 0.25], r: [0.22, 0, 0] }));
  for (const x of [-0.66, -0.24, 0.24, 0.66]) l.push(pieza(caja(0.055, 0.72, 0.055, 0.015), C.blanco, { p: [x, y0 + 0.4, z + 0.43] }));
  for (const s of [-1, 1]) {
    l.push(pieza(caja(0.42, 0.04, 0.045, 0.012), C.blanco, { p: [s * 0.45, y0 + 0.31, z + 0.43] }));
    for (let i = 0; i < 4; i++) l.push(pieza(caja(0.028, 0.26, 0.028, 0.008), C.blanco, { p: [s * (0.32 + i * 0.085), y0 + 0.17, z + 0.43] }));
  }
  for (let i = 0; i < 3; i++) l.push(pieza(caja(0.42, 0.07, 0.14, 0.02), '#F9E3BC', { p: [0, y0 - 0.1 - i * 0.12, z + 0.56 + i * 0.1] }));
  return unir(l);
}

/* ---------- pipa con pajilla y sombrilla ---------- */
function pipa(seg) {
  const l = [], cuerpo = new LatheGeometry(v2([[0, 0], [0.34, 0.01], [0.5, 0.1], [0.62, 0.32], [0.63, 0.55], [0.55, 0.78], [0.47, 0.88]]), seg);
  l.push(pieza(deformar(cuerpo, (v) => { const a = Math.atan2(v.z, v.x), k = 1 + 0.03 * Math.cos(a * 3); v.x *= k; v.z *= k; }), '#3FA64B'));
  l.push(pieza(new CylinderGeometry(0.34, 0.5, 0.26, 9, 1), '#F6E7C6', { p: [0, 0.97, 0], plano: true }));
  l.push(pieza(new TorusGeometry(0.235, 0.035, 10, 28), '#FFFFFF', { p: [0, 1.1, 0], r: [Math.PI / 2, 0, 0] }), pieza(new CylinderGeometry(0.23, 0.23, 0.02, 24), '#CFEAF2', { p: [0, 1.098, 0] }));
  const paj = new Vector3(0.28, 1, 0.1).normalize(), e = new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), paj));
  for (let i = 0; i < 9; i++) { const p = paj.clone().multiplyScalar(0.05 + i * 0.095).add(new Vector3(0.05, 1.0, 0.03)); l.push(pieza(new CylinderGeometry(0.042, 0.042, 0.096, 12), i % 2 ? C.blanco : C.coral, { p: p.toArray(), r: [e.x, e.y, e.z] })); }
  const fin = paj.clone().multiplyScalar(0.05 + 8.4 * 0.095).add(new Vector3(0.05, 1.0, 0.03));
  l.push(pieza(new SphereGeometry(0.043, 12, 10), C.coral, { p: fin.toArray() }), pieza(new CylinderGeometry(0.042, 0.042, 0.26, 12), C.coral, { p: [fin.x + 0.125, fin.y + 0.03, fin.z], r: [0, 0, -1.33] }));
  /* sombrilla */
  const s = [pieza(new CylinderGeometry(0.014, 0.014, 0.95, 8), '#C98249', { p: [0, -0.35, 0] })];
  for (let i = 0; i < 10; i++) { const g = new ConeGeometry(0.44, 0.2, 2, 1, true, i / 10 * Math.PI * 2, Math.PI / 5); s.push(pieza(g, i % 2 ? C.amarillo : C.coral, { plano: true })); const d = g.clone(); d.scale(0.985, 0.985, 0.985); const q = d.toNonIndexed(), p = q.attributes.position; for (let j = 0; j < p.count; j += 3) { const a = [p.getX(j), p.getY(j), p.getZ(j)]; p.setXYZ(j, p.getX(j + 1), p.getY(j + 1), p.getZ(j + 1)); p.setXYZ(j + 1, ...a); } q.computeVertexNormals(); s.push(pieza(q, C.naranja)); }
  s.push(pieza(new SphereGeometry(0.03, 10, 8), C.cafe, { p: [0, 0.11, 0] }));
  l.push(mover(unir(s), { p: [-0.32, 1.52, 0.02], r: [0.12, 0, 0.42] }));
  return unir(l);
}

/* ---------- limón: rodaja o media luna ---------- */
function limon(R, media) {
  const an = media ? Math.PI : Math.PI * 2, l = [];
  const sec = (r, a0, a1) => { const s = new Shape(); if (a1 - a0 > 6.2) s.absarc(0, 0, r, 0, Math.PI * 2); else { s.moveTo(Math.cos(a0) * r, Math.sin(a0) * r); s.absarc(0, 0, r, a0, a1); s.closePath(); } return s; };
  const capa = (r, t, col, b) => l.push(pieza(extruir(sec(r - b, 0, an), t - b * 2, b, 3, 30), col, { p: [0, 0, -t / 2 + b] }));
  capa(R, 0.2, C.cascara, 0.035); capa(R * 0.91, 0.215, '#F4F9DC', 0.01);
  const n = media ? 4 : 8;
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) / n * an, h = an / n / 2 * 0.8, s = new Shape(), r0 = R * 0.16, r1 = R * 0.78;
    s.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); s.lineTo(Math.cos(a - h) * r1, Math.sin(a - h) * r1);
    s.quadraticCurveTo(Math.cos(a) * r1 * 1.13, Math.sin(a) * r1 * 1.13, Math.cos(a + h) * r1, Math.sin(a + h) * r1); s.closePath();
    l.push(pieza(extruir(s, 0.2, 0.022, 2, 8), C.lima, { p: [0, 0, -0.1] }));
  }
  return unir(l);
}

/* ---------- patacones ---------- */
function patacon(R, k) {
  const p = [[0, 0], [R * 0.8, 0], [R * 0.96, 0.03], [R, 0.09], [R * 0.95, 0.15], [R * 0.84, 0.175]];
  for (let r = 0.78; r > 0.02; r -= 0.09) p.push([R * r, 0.165]);
  p.push([0, 0.165]);
  const g = deformar(new LatheGeometry(v2(p), 72), (v) => {
    const a = Math.atan2(v.z, v.x), r = Math.hypot(v.x, v.z), q = 1 + (r / R) * (0.05 * Math.sin(a * 3 + k) + 0.035 * Math.sin(a * 7 + k * 2)); v.x *= q; v.z *= q;
    const f = Math.sin(a * 11 + k * 3 + Math.sin(a * 4)) * (r / R); v.x *= 1 + 0.03 * f; v.z *= 1 + 0.03 * f;
    if (v.y > 0.1) v.y += 0.035 * ruido(v.x * 5 + k, k, v.z * 5) + 0.022 * f - 0.03 * Math.exp(-((r / R - 0.45) ** 2) * 60);
  });
  return pieza(g, (x, y, z) => { const n = ruido(x * 3.4 + k * 3, 1, z * 3.4), r = Math.hypot(x, z) / R; return y < 0.07 || r > 0.95 ? '#C9780F' : r > 0.86 || n > 0.5 ? '#E79A1C' : Math.abs(r - 0.45) < 0.035 ? '#EFA927' : '#FFC231'; });
}
const patacones = () => unir([mover(patacon(0.62, 1), { p: [0, 0, 0], r: [0, 0, 0.03] }), mover(patacon(0.58, 2.4), { p: [0.16, 0.18, -0.04], r: [0.04, 1, -0.05] }), mover(patacon(0.6, 4), { p: [-0.42, 0.42, 0.36], r: [0.95, 0.2, 0.32] })]);

/* ---------- pargo ---------- */
function pargo() {
  const L = 2.7, l = [], cx = (u) => L * (u - 0.45);
  const tab = (t) => (u) => { let i = 0; while (i < t.length - 2 && u > t[i + 1][0]) i++; const [a, b] = [t[i], t[i + 1]], k = Math.min(1, Math.max(0, (u - a[0]) / (b[0] - a[0]))), s = k * k * (3 - 2 * k); return a[1] + (b[1] - a[1]) * (k * 0.45 + s * 0.55); };
  const lomo = tab([[0, 0.03], [0.05, 0.17], [0.15, 0.36], [0.3, 0.52], [0.45, 0.5], [0.65, 0.33], [0.85, 0.15], [1, 0.13]]);
  const panza = tab([[0, 0.03], [0.05, 0.13], [0.15, 0.26], [0.3, 0.38], [0.45, 0.38], [0.65, 0.24], [0.85, 0.12], [1, 0.12]]);
  const ancho = tab([[0, 0.03], [0.05, 0.12], [0.18, 0.23], [0.35, 0.28], [0.55, 0.21], [0.8, 0.09], [1, 0.045]]);
  const curva = (x) => 0.1 * Math.sin(x * 1.3);
  const nu = 44, nv = 32, pos = [], idx = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j < nv; j++) {
    const u = i / nu, a = j / nv * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), x = cx(u);
    pos.push(x, (s > 0 ? lomo(u) : panza(u)) * Math.sign(s) * Math.pow(Math.abs(s), 0.92), ancho(u) * c + curva(x));
    if (i < nu) { const p = i * nv + j, q = i * nv + (j + 1) % nv; idx.push(p, p + nv, q, q, p + nv, q + nv); }
  }
  const b = new BufferGeometry(); b.setAttribute('position', new Float32BufferAttribute(pos, 3)); b.setIndex(idx); b.computeVertexNormals();
  l.push(pieza(b, (x, y) => (y < -0.13 ? '#FFB08F' : x < cx(0.2) ? '#D42E18' : '#EA3A20')));
  const enCurva = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + curva(p.getX(i))); return g; };
  const aleta = (pts, d, col) => l.push(enCurva(pieza(extruir(forma(pts), d, 0.018), col, { p: [0, 0, -d / 2] })));
  const X = cx(1) - 0.06;
  aleta([[X, 0.1], [X + 0.24, 0.27], [X + 0.6, 0.52], [X + 0.48, 0.2], [X + 0.42, 0], [X + 0.48, -0.2], [X + 0.58, -0.46], [X + 0.24, -0.24], [X, -0.1]], 0.05, C.coralO);
  const dor = [[cx(0.2), 0.36]]; for (let i = 0; i < 8; i++) { const u = 0.23 + i * 0.062; dor.push([cx(u + 0.02), lomo(u) + 0.26 - i * 0.014], [cx(u + 0.045), lomo(u) + 0.15 - i * 0.01]); } dor.push([cx(0.76), 0.18]);
  aleta(dor, 0.04, C.coralO);
  aleta([[cx(0.58), -0.26], [cx(0.66), -0.46], [cx(0.74), -0.36], [cx(0.77), -0.13]], 0.04, C.coralO);
  aleta([[cx(0.28), -0.33], [cx(0.36), -0.6], [cx(0.42), -0.5], [cx(0.42), -0.32]], 0.04, C.coralO);
  for (const s of [-1, 1]) {
    const X0 = cx(0.115), z = s * 0.165;
    l.push(pieza(new SphereGeometry(0.088, 18, 14), C.blanco, { p: [X0, 0.12, z + curva(X0)], s: [1, 1, 0.55] }), pieza(new SphereGeometry(0.05, 14, 10), C.noche, { p: [X0 - 0.01, 0.12, z + s * 0.035 + curva(X0)], s: [1, 1, 0.5] }));
    /* agalla y cortes de la plancha */
    const arco = (u, r, y0, y1, col, g) => { const pt = []; for (let i = 0; i <= 8; i++) { const y = y0 + (y1 - y0) * i / 8, uu = u + r * Math.sin(i / 8 * Math.PI), m = y > 0 ? lomo(uu) : panza(uu), x = cx(uu); pt.push(new Vector3(x, y, curva(x) + s * ancho(uu) * Math.sqrt(Math.max(0, 1 - (y / m) ** 2)))); } l.push(pieza(new TubeGeometry(new CatmullRomCurve3(pt), 14, g, 7), col)); };
    arco(0.215, 0.03, -0.17, 0.26, '#A82413', 0.017);
    [0.36, 0.47, 0.58].forEach((u, i) => arco(u, 0.022, -0.12, 0.3 - i * 0.05, '#7E1D10', 0.03));
    const ap = extruir(forma([[0, 0.05], [0.2, 0.13], [0.38, 0.05], [0.32, -0.06], [0.16, -0.1], [0, -0.05]]), 0.02, 0.014);
    l.push(pieza(ap, C.coralO, { p: [cx(0.25), -0.1, s * 0.27 + curva(cx(0.25))], r: [0, -s * 0.38, -0.3] }));
  }
  l.push(pieza(new TorusGeometry(0.07, 0.014, 8, 14, 1.7), '#8E1F10', { p: [cx(0.045), -0.0, curva(cx(0.05)) + 0.09], r: [0, -0.4, 3.6] }));
  return unir(l);
}

/* ---------- chile panameño ---------- */
function chile(col, colO) {
  const p = [[0, 0], [0.05, 0.02], [0.16, 0.12], [0.3, 0.27], [0.36, 0.42], [0.33, 0.55], [0.2, 0.63], [0.07, 0.6], [0, 0.58]];
  const cur = []; const cc = new CatmullRomCurve3(p.map((q) => new Vector3(q[0], q[1], 0))); for (let i = 0; i <= 26; i++) { const q = cc.getPoint(i / 26); cur.push([Math.max(0, q.x), q.y]); }
  const g = deformar(new LatheGeometry(v2(cur), 48), (v) => { const a = Math.atan2(v.z, v.x), k = 1 + 0.12 * Math.cos(a * 4) * Math.sin(Math.min(1, v.y / 0.6) * Math.PI * 0.8) + 0.05 * Math.sin(v.y * 18 + a); v.x *= k; v.z *= k; });
  return unir([pieza(g, col), pieza(new ConeGeometry(0.15, 0.07, 10), C.hojaO, { p: [0, 0.64, 0] }), pieza(new TubeGeometry(new CatmullRomCurve3([new Vector3(0, 0.6, 0), new Vector3(0.02, 0.75, 0), new Vector3(0.12, 0.88, 0.02)]), 10, 0.032, 9), C.hoja)]);
}

/* ---------- panga ---------- */
function bote() {
  const L = 1.9, nu = 30, nv = 18, l = [];
  const casco = (e, y0, col) => {
    const pos = [], idx = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nu, v = j / nv * 2 - 1, b = (0.4 - e) * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, u - 0.25) / 0.75, 2.4)), 0.7) * (0.86 + 0.14 * Math.min(1, u * 4));
      const borde = 0.36 + 0.24 * u * u * u, a = Math.abs(v);
      pos.push(L * (u - 0.5) * (1 - e * 0.4), y0 + (borde - y0) * Math.pow(a, 2.3), Math.sign(v) * b * Math.pow(a, 0.62));
      if (i < nu && j < nv) { const p = i * (nv + 1) + j; const t = [p, p + nv + 1, p + 1, p + 1, p + nv + 1, p + nv + 2]; idx.push(...(e ? t.slice().reverse() : t)); }
    }
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return pieza(g, col);
  };
  const orilla = []; for (const s of [1, -1]) for (let k = 0; k <= 14; k++) { const u = s > 0 ? k / 14 : 1 - k / 14, b = 0.385 * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, u - 0.25) / 0.75, 2.4)), 0.7) * (0.86 + 0.14 * Math.min(1, u * 4)); if (s < 0 && k === 0) continue; orilla.push(new Vector3(L * (u - 0.5), 0.36 + 0.24 * u * u * u, s * b)); }
  l.push(casco(0, 0, (x, y) => (y > 0.27 + 0.2 * Math.pow(Math.max(0, x / L + 0.5), 3) ? C.amarillo : C.coral)), casco(0.045, 0.07, '#F9E3BC'));
  l.push(pieza(new TubeGeometry(new CatmullRomCurve3(orilla, true), 80, 0.032, 8, true), C.blanco));
  l.push(pieza(caja(0.05, 0.33, 0.62, 0.02), C.coralO, { p: [-L / 2 + 0.03, 0.22, 0] }));
  for (const x of [-0.45, 0.1]) l.push(pieza(caja(0.2, 0.05, 0.68, 0.02), C.blanco, { p: [x, 0.3, 0] }));
  l.push(pieza(caja(0.17, 0.26, 0.2, 0.05), C.noche, { p: [-L / 2 - 0.05, 0.46, 0] }), pieza(caja(0.07, 0.4, 0.07, 0.02), C.noche, { p: [-L / 2 - 0.05, 0.16, 0] }));
  return unir(l);
}

/* ---------- letras ---------- */
function letra(ch, H, poco) {
  const d = LETRAS[ch], sp = new ShapePath();
  d.d.forEach((o) => (o[0] === 'M' ? sp.moveTo(o[1], o[2]) : o[0] === 'L' ? sp.lineTo(o[1], o[2]) : o[0] === 'Q' ? sp.quadraticCurveTo(o[1], o[2], o[3], o[4]) : sp.bezierCurveTo(o[1], o[2], o[3], o[4], o[5], o[6])));
  const k = H / LETRAS.cap, g = new ExtrudeGeometry(sp.toShapes(false), { depth: 0.42 / k, bevelEnabled: true, bevelThickness: 0.05 / k, bevelSize: 0.035 / k, bevelSegments: poco ? 2 : 4, curveSegments: poco ? 4 : 7 });
  g.scale(k, k, k); g.computeBoundingBox();
  const b = g.boundingBox, w = b.max.x - b.min.x; g.translate(-(b.min.x + b.max.x) / 2, -H / 2, -0.21);
  const f = 0.21 + 0.042;
  return { g: pieza(g, (x, y, z) => (Math.abs(z) > f ? '#F6B000' : '#D2301B')), w };
}

/* ---------- mar ---------- */
const OLAS = [[0.13, 0.85, 0.45, 1.1], [0.085, -0.55, 1.15, 0.85], [0.04, 2.1, -0.75, 1.7]];
const ola = (x, z, t) => { let h = 0; for (const o of OLAS) h += o[0] * Math.sin(o[1] * x + o[2] * z + o[3] * t); return h; };
const glOla = 'uniform float uT;float ola(vec2 p){return ' + OLAS.map((o) => `${o[0].toFixed(4)}*sin(${o[1].toFixed(4)}*p.x+${o[2].toFixed(4)}*p.y+${o[3].toFixed(4)}*uT)`).join('+') + ';}\nvarying vec3 vP;\n';
const FRENTE = 4.7, FONDO = -9, NL = 9;

function montar(canvas, opciones = {}) {
  if (!canvas) return null;
  let renderer;
  try { renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
  if (!renderer.getContext()) return null;
  semilla = 7;
  const poco = canvas.clientWidth < 760, seg = poco ? 48 : 84;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = SRGBColorSpace; renderer.toneMapping = NoToneMapping; renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap; renderer.setClearColor(0, 0);

  const escena = new Scene(), camara = new PerspectiveCamera(30, 1, 1, 80);
  const pm = new PMREMGenerator(renderer), sala = new RoomEnvironment(), amb = pm.fromScene(sala, 0.04);
  escena.environment = amb.texture; escena.environmentIntensity = 0.36; pm.dispose();
  escena.add(new HemisphereLight('#FFF6E4', '#7FB3CF', 0.95));
  const sol = new DirectionalLight('#FFF3DD', 2.1); sol.position.set(-6.5, 11, 8.5); sol.castShadow = true;
  sol.shadow.mapSize.setScalar(poco ? 1024 : 2048); Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 8, bottom: -7, near: 1, far: 34 }); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.03; sol.shadow.radius = 5;
  escena.add(sol, sol.target);

  const mat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.46, metalness: 0 });
  const malla = (g, m = mat) => { const o = new Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };

  /* disco de sol, plano */
  const disco = new Mesh(new CircleGeometry(1, 96), new MeshBasicMaterial({ color: C.amarillo, toneMapped: false })); escena.add(disco);

  /* mar */
  const uT = { value: 0 }, uI = { value: new Vector3(0, 0, PLATO) }, uL = { value: Array.from({ length: NL }, () => new Vector3(0, 99, 0)) }, uB = { value: new Vector3() };
  const mMar = new MeshStandardMaterial({ color: C.celeste, roughness: 0.32 });
  mMar.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uT, uI, uL, uB });
    s.vertexShader = glOla + s.vertexShader.replace('#include <beginnormal_vertex>', 'float e=.05;float h0=ola(position.xz);vec3 objectNormal=normalize(vec3(h0-ola(position.xz+vec2(e,0.)),e,h0-ola(position.xz+vec2(0.,e))));')
      .replace('#include <begin_vertex>', 'vec3 transformed=vec3(position.x,h0,position.z);vP=transformed;');
    s.fragmentShader = `uniform float uT;uniform vec3 uI;uniform vec3 uB;uniform vec3 uL[${NL}];varying vec3 vP;\n` + s.fragmentShader.replace('#include <color_fragment>', `
      vec3 hondo=vec3(.010,.300,.610),claro=vec3(.105,.560,.850);
      diffuseColor.rgb=mix(hondo,claro,smoothstep(-.2,.22,vP.y));
      vec2 d=vP.xz-uI.xy;float a=atan(d.y,d.x),r=length(d)-uI.z;
      float f=1.-smoothstep(-.02,.0,r-.16-.07*sin(a*9.+uT*.9)-.05*sin(a*17.-uT*1.3));
      float k=.62+.12*sin(uT*.8);float r2=r-k-.06*sin(a*7.-uT);f=max(f,(1.-smoothstep(.03,.05,abs(r2)))*step(.05,sin(a*5.+uT*.3)));
      for(int i=0;i<${NL};i++){vec2 q=abs(vP.xz-uL[i].xy)-vec2(uL[i].z*.42,.18);float s=length(max(q,0.))+min(max(q.x,q.y),0.);f=max(f,1.-smoothstep(.14,.17,s+.03*sin(vP.x*9.+uT*2.)));}
      vec2 b=(vP.xz-uB.xy);float s2=length(b*vec2(.55,1.))-.55;f=max(f,1.-smoothstep(.0,.03,s2));
      float brillo=sin(vP.x*1.7+vP.z*3.1+uT*.7)*sin(vP.x*.9-vP.z*5.3-uT*.5);f=max(f,.55*smoothstep(.93,.95,brillo));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),f);`);
  };
  const gMar = new PlaneGeometry(64, FRENTE - FONDO, poco ? 200 : 300, poco ? 40 : 64); gMar.rotateX(-Math.PI / 2); gMar.translate(0, 0, (FRENTE + FONDO) / 2);
  const mar = new Mesh(gMar, mMar); mar.receiveShadow = true; mar.frustumCulled = false; escena.add(mar);
  /* corte del mar: color exacto de la sección que sigue en la página */
  const mCorte = new MeshBasicMaterial({ color: opciones.colorAgua || C.celeste, toneMapped: false });
  mCorte.onBeforeCompile = (s) => {
    s.uniforms.uT = uT;
    s.vertexShader = glOla + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position;float oo=ola(vec2(position.x,position.z));if(position.y>-.01)transformed.y=oo;vP=vec3(position.x,transformed.y,oo);');
    s.fragmentShader = 'varying vec3 vP;\n' + s.fragmentShader.replace('#include <color_fragment>', 'float pr=vP.z-vP.y;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),1.-smoothstep(.055,.075,pr));');
  };
  const gC = new PlaneGeometry(64, 14, 300, 1); gC.translate(0, -7, FRENTE);
  const corte = new Mesh(gC, mCorte); corte.frustumCulled = false; escena.add(corte);

  /* isla */
  const isla = new Group(), giro = new Group(); isla.add(giro); escena.add(isla);
  const gp = malla(plato(seg), new MeshStandardMaterial({ vertexColors: true, roughness: 0.22 })); giro.add(gp);
  const ga = malla(arena(seg), new MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })); giro.add(ga);
  const cosas = [];
  const poner = (obj, x, z, o = {}) => {
    const g = new Group(); g.add(obj); g.position.set(x, (o.y ?? ALTURA_ARENA(x, z) - 0.03), z); g.rotation.set(...(o.r || [0, 0, 0])); g.scale.setScalar(o.s || 1);
    g.userData = { y0: g.position.y, s0: o.s || 1, dy: 0, v: 0, ap: 0, vap: 0, quieto: true }; obj.traverse((m) => { m.userData.cosa = g; }); giro.add(g); cosas.push(g); return g;
  };
  poner(cerro(mat, poco), CERRO.x, CERRO.z, { y: 0.32 });
  const tr = tronco(), palma = new Group(), cop = malla(copa()); cop.position.copy(tr.punta); palma.add(malla(tr.g), cop); poner(palma, -1.45, -0.85, { r: [0, 0.25, 0], s: 1.12 });
  poner(malla(casita()), 1.38, -0.5, { r: [0, -0.28, 0], s: 1.16 });
  poner(malla(pargo()), -0.05, 1.6, { y: 0.8, r: [0.12, -0.16, 0.2], s: 1.12 });
  poner(malla(pipa(poco ? 28 : 44)), 2.08, 1.12, { y: 0.2, r: [0, 0.5, -0.06], s: 1.0 });
  poner(malla(patacones()), -2.12, 0.5, { y: 0.24, r: [0, 0.35, 0], s: 1.05 });
  poner(malla(chile(C.amarillo)), 1.12, 2.22, { y: 0.32, r: [0.25, 0, -1.0], s: 0.9 });
  poner(malla(chile('#F0431F')), 0.62, 2.52, { y: 0.3, r: [0.5, 0.6, 0.9], s: 0.82 });
  const lim1 = malla(limon(0.5, false)); poner(lim1, -1.72, 1.98, { y: 0.62, r: [-0.42, 0.35, 0.2], s: 0.92 });
  poner(malla(limon(0.52, true)), -0.85, 2.62, { y: 0.32, r: [-0.25, -0.15, 0.05], s: 0.92 });
  poner(malla(limon(0.55, false)), 0.5, -2.45, { y: 0.72, r: [0.35, 0.1, 0], s: 1 });
  poner(malla(patacones()), 1.6, -1.95, { y: 0.24, r: [0, 2.6, 0], s: 0.9 });
  poner(malla(chile(C.naranja)), -0.9, -2.2, { y: 0.3, r: [0.3, 0, 0.8], s: 0.85 });

  const panga = malla(bote()); escena.add(panga);

  /* letras */
  const PAL = 'CARIBBEAN', geos = {}, letras = [];
  for (const ch of PAL) {
    const d = geos[ch] || (geos[ch] = letra(ch, 1.42, poco)), m = malla(d.g);
    m.userData.letra = letras.length; escena.add(m);
    letras.push({ m, w: d.w, x: 0, z: 0, y: 0, v: 0, rx: 0, rz: 0, vrx: 0, vrz: 0, esc: 1, aire: false, espera: -1 });
  }

  /* gotas del chapuzón */
  const NG = 70, gotas = new InstancedMesh(new SphereGeometry(0.075, 10, 8), new MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.25 }), NG), G = Array.from({ length: NG }, () => ({ v: 0, p: new Vector3(), d: new Vector3() }));
  gotas.frustumCulled = false; gotas.castShadow = false; escena.add(gotas); let ig = 0; const _o = new Object3D();
  const chapuzon = (x, z, f) => { for (let i = 0; i < 7; i++) { const g = G[ig++ % NG], a = Math.random() * 6.28, k = 0.5 + Math.random() * 0.8; g.v = 1; g.p.set(x + Math.cos(a) * 0.3, ola(x, z, uT.value), z + Math.sin(a) * 0.2); g.d.set(Math.cos(a) * k, (1.6 + Math.random() * 1.8) * f, Math.sin(a) * k * 0.6); } };

  /* encuadre: ancla la línea de letras abajo y mide el ancho en unidades */
  let W = 0, H = 0, retrato = false; const base = new Vector3(), mira = new Vector3();
  function encuadrar() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; if (w === W && h === H) return false; W = w; H = h;
    renderer.setSize(w, h, false); retrato = w < 900;
    const D = 23, ang = retrato ? 0.52 : 0.38;
    const anchoU = retrato ? 7.75 : 14.6, ppu = retrato ? Math.min(w / anchoU, 96) : Math.min(w / anchoU, h / 7.6);
    camara.fov = 2 * Math.atan(h / (2 * ppu * D)) * 180 / Math.PI; camara.aspect = w / h;
    mira.set(0, 0, 3); base.set(0, Math.sin(ang) * D, 3 + Math.cos(ang) * D);
    /* el punto "mira" cae a esta distancia del borde inferior */
    const bajo = (retrato ? 2.0 : 1.35) * ppu; camara.setViewOffset(w, h, 0, -(h / 2 - bajo), w, h); camara.updateProjectionMatrix();
    const ix = retrato ? 0 : 3.3, iz = retrato ? -4.1 : -1.5, ie = retrato ? 0.98 : 1.14;
    isla.position.set(ix, 0.1, iz); isla.scale.setScalar(ie); uI.value.set(ix, iz, PLATO * ie * 0.93);
    disco.position.set(ix + (retrato ? 0 : 0.25), retrato ? 1.2 : 0.6, -9.4); disco.scale.setScalar(retrato ? 4.1 : 5.3);
    sol.target.position.set(ix * 0.5, 0, 0.5); sol.position.set(ix * 0.5 - 5.5, 10, 12);
    panga.userData.b = retrato ? [3.0, -7.4, 0.8] : [-3.6, -1.9, 1.05];
    /* letras */
    const filas = retrato ? [[0, 5, 0.95, 0.96], [5, 9, 3.7, 0.96]] : [[0, 9, 3.75, 0.93]];
    filas.forEach(([a, b, z, e]) => {
      const sep = 0.1; let t = -sep; for (let i = a; i < b; i++) t += letras[i].w * e + sep;
      let x = -t / 2; for (let i = a; i < b; i++) { const L = letras[i]; L.esc = e; L.x = x + L.w * e / 2; L.z = z + (i % 2 ? 0.1 : -0.06); x += L.w * e + sep; L.m.scale.setScalar(e); if (!L.aire) L.y = piso(L); }
    });
    return true;
  }
  const piso = (L) => ola(L.x, L.z, uT.value) + 0.6 * L.esc;

  function brincar(L, f = 1) { if (L.aire && L.y > piso(L) + 0.25) return; L.aire = true; L.v = 5.6 * f; L.vrz = (Math.random() - 0.5) * 2.4; L.vrx = -1.2 * f; chapuzon(L.x, L.z, f * 0.8); }
  function saltar(c, f = 1) { const u = c.userData; if (!u.quieto) return; u.quieto = false; u.v = 3.1 * f; u.vap = -2.2; }

  /* estado */
  let lento = 0, pr = renderer.getPixelRatio(); let t = 0, animado = !opciones.quieto, visible = true, destruido = false, raf = 0, ant = 0, sucio = true;
  let gBase = -0.06, gVel = 0, arr = null, px = 0, py = 0, cx = 0, cy = 0, sobre = null, prox = 0.9, puntero = null, hist = null;
  const rayo = new Raycaster(), nd = new Vector2();

  function paso(dt) {
    t += dt; uT.value = t;
    if (t > prox) { letras.forEach((L, i) => { L.espera = t + i * 0.11; }); prox = t + 11; }
    letras.forEach((L, i) => {
      if (L.espera > 0 && t >= L.espera) { L.espera = -1; brincar(L, 1); }
      const p = piso(L);
      if (L.aire) {
        const antes = L.y; L.v -= 13 * dt; L.y += L.v * dt; L.rx += L.vrx * dt; L.rz += L.vrz * dt;
        if (L.y < p && L.v < 0) { if (L.v < -1.6 && antes >= p) { chapuzon(L.x, L.z, Math.min(1, -L.v / 5)); L.v *= -0.42; L.vrz *= -0.5; L.vrx *= -0.4; L.y = p; } else L.aire = false; }
      } else { L.v += ((p - L.y) * 60 - L.v * 7) * dt; L.y += L.v * dt; }
      const am = 1 - Math.exp(-dt * 5);
      const inc = (ola(L.x + 0.4, L.z, t) - ola(L.x - 0.4, L.z, t)) / 0.8; L.rz += (inc * 0.8 + 0.035 * Math.sin(i * 2.1) - L.rz) * am; L.rx += (-0.1 + 0.05 * Math.sin(t * 1.1 + i) - L.rx) * am;
    });
    G.forEach((g) => { if (g.v > 0) { g.d.y -= 8 * dt; g.p.addScaledVector(g.d, dt); g.v -= dt * 1.25; if (g.p.y < -0.3) g.v = 0; } });
    cosas.forEach((c) => {
      const u = c.userData; if (u.quieto) return;
      u.v -= 12 * dt; u.dy += u.v * dt; if (u.dy < 0) { u.dy = 0; if (u.v < -1.2) { u.vap = -Math.min(3, -u.v); u.v *= -0.35; } else u.v = 0; }
      u.vap += (-u.ap * 190 - u.vap * 11) * dt; u.ap += u.vap * dt;
      if (u.dy === 0 && u.v === 0 && Math.abs(u.ap) < 0.002 && Math.abs(u.vap) < 0.02) { u.quieto = true; u.ap = 0; }
    });
  }
  function colocar() {
    letras.forEach((L, i) => { L.m.position.set(L.x, L.y, L.z); L.m.rotation.set(L.rx, 0.05 * Math.sin(i * 1.7), L.rz); uL.value[i].set(L.x, Math.abs(L.y - piso(L)) < 0.3 ? L.z : 99, L.w * L.esc); });
    G.forEach((g, i) => { _o.position.copy(g.p); _o.scale.setScalar(Math.max(0, Math.min(1, g.v * 1.6))); _o.updateMatrix(); gotas.setMatrixAt(i, _o.matrix); }); gotas.instanceMatrix.needsUpdate = true;
    cosas.forEach((c) => { const u = c.userData; c.position.y = u.y0 + u.dy; c.scale.set(u.s0 * (1 - u.ap * 0.5), u.s0 * (1 + u.ap), u.s0 * (1 - u.ap * 0.5)); });
    cop.rotation.set(0.05 * Math.sin(t * 1.3), 0.06 * Math.sin(t * 0.7), 0.05 * Math.sin(t * 0.9 + 1));
    const X = isla.position.x, Z = isla.position.z;
    isla.position.y = 0.12 + 0.55 * ola(X, Z, t); isla.rotation.set(0.07 + 0.02 * Math.sin(t * 0.8), 0, 0.022 * Math.sin(t * 0.65 + 1));
    giro.rotation.y = gBase + 0.42 * Math.sin(t * 0.24);
    const b = panga.userData.b, bx = b[0] + 0.35 * Math.sin(t * 0.21), bz = b[1] + 0.2 * Math.cos(t * 0.17); uB.value.set(bx, bz, 0); panga.scale.setScalar(b[2]);
    panga.position.set(bx, ola(bx, bz, t) - 0.12, bz); panga.rotation.set(0.6 * (ola(bx, bz + 0.3, t) - ola(bx, bz - 0.3, t)), (retrato ? 2.7 : 0.42) + 0.08 * Math.sin(t * 0.3), (ola(bx + 0.6, bz, t) - ola(bx - 0.6, bz, t)) * 0.6);
    camara.position.set(base.x + cx * 1.3, base.y - cy * 0.7, base.z); camara.lookAt(mira);
  }
  function pintar() { colocar(); renderer.render(escena, camara); sucio = false; }
  function bucle(ms) {
    raf = 0; if (destruido || !visible || document.hidden) return;
    const real = ms - ant, dt = Math.min(0.05, real / 1000 || 0.016); ant = ms;
    /* si el equipo no da abasto, baja la resolución por pasos */
    if (animado && real < 1000 && (lento += real > 36 ? 1 : -0.5) > 30 && pr > 1) { pr = Math.max(1, pr - 0.5); renderer.setPixelRatio(pr); lento = 0; } if (lento < 0) lento = 0;
    if (encuadrar()) sucio = true;
    if (!arr && Math.abs(gVel) > 0.002) { gBase += gVel * dt; gVel *= Math.exp(-dt * 2.2); sucio = true; }
    if (animado) { for (let r = dt; r > 0; r -= 0.017) paso(Math.min(r, 0.017)); const k = 1 - Math.exp(-dt * 4); cx += (px - cx) * k; cy += (py - cy) * k; mirar(); sucio = true; }
    if (sucio) pintar();
    pedir();
  }
  const pedir = () => { if (!raf && !destruido && visible && !document.hidden && (animado || arr || Math.abs(gVel) > 0.002 || sucio)) raf = requestAnimationFrame(bucle); };
  const despertar = () => { sucio = true; if (!raf) { ant = performance.now(); pedir(); } };

  /* puntero */
  const blancos = () => [...letras.map((l) => l.m), ...cosas];
  function tocar(e) { const r = canvas.getBoundingClientRect(); nd.set((e.x - r.left) / r.width * 2 - 1, 1 - (e.y - r.top) / r.height * 2); rayo.setFromCamera(nd, camara); const h = rayo.intersectObjects(blancos(), true)[0]; return h ? h.object : null; }
  function mirar() {
    if (!puntero || arr) return; const o = tocar(puntero); puntero = null; const c = o && (o.userData.cosa || o);
    if (c !== sobre) { sobre = c; if (o) { if (o.userData.letra !== undefined) brincar(letras[o.userData.letra], 0.85); else saltar(c, 0.8); } }
    canvas.style.cursor = o ? 'pointer' : 'grab';
  }
  const enMover = (e) => {
    const r = canvas.getBoundingClientRect(); px = (e.clientX - r.left) / r.width * 2 - 1; py = (e.clientY - r.top) / r.height * 2 - 1;
    if (arr && e.pointerId === arr.id) { const d = e.clientX - arr.x; arr.mov += Math.abs(d); arr.x = e.clientX; const g = d / Math.max(260, r.width * (retrato ? 0.5 : 0.22)); gBase += g; const n = performance.now(); gVel = gVel * 0.6 + 0.4 * g / Math.max(0.008, (n - arr.t) / 1000); arr.t = n; despertar(); }
    else if (e.pointerType === 'mouse') puntero = { x: e.clientX, y: e.clientY };
  };
  const enBajar = (e) => { if (e.button) return; arr = { id: e.pointerId, x: e.clientX, x0: e.clientX, y0: e.clientY, t: performance.now(), mov: 0 }; gVel = 0; try { canvas.setPointerCapture(e.pointerId); } catch (_) {} canvas.style.cursor = 'grabbing'; despertar(); };
  const enSoltar = (e) => {
    if (!arr) return; const a = arr; arr = null; canvas.style.cursor = 'grab'; gVel = Math.max(-4, Math.min(4, gVel)); if (performance.now() - a.t > 90) gVel = 0;
    if (e.type === 'pointerup' && a.mov < 6 && animado) { const o = tocar({ x: a.x0, y: a.y0 }); if (o) { if (o.userData.letra !== undefined) brincar(letras[o.userData.letra], 1.1); else saltar(o.userData.cosa, 1.1); } }
    despertar();
  };
  const enSalir = () => { px = py = 0; };
  canvas.style.touchAction = 'pan-y'; canvas.style.cursor = 'grab';
  const ev = [['pointermove', enMover], ['pointerdown', enBajar], ['pointerup', enSoltar], ['pointercancel', enSoltar], ['pointerleave', enSalir]]; ev.forEach(([n, f]) => canvas.addEventListener(n, f));
  const ro = new ResizeObserver(() => { sucio = true; if (visible && encuadrar()) pintar(); }); ro.observe(canvas);
  const io = new IntersectionObserver((l) => { visible = l[l.length - 1].isIntersecting; if (visible) despertar(); }); io.observe(canvas);
  const enVer = () => { if (!document.hidden) despertar(); }; document.addEventListener('visibilitychange', enVer);
  const enPerder = (e) => { e.preventDefault(); if (opciones.alPerder) opciones.alPerder(); }; canvas.addEventListener('webglcontextlost', enPerder);

  encuadrar(); letras.forEach((L, i) => { L.y = piso(L); L.rx = -0.1; L.rz = 0.06 * Math.sin(i * 2.1); }); pintar(); despertar();

  return {
    pausar() { animado = false; gVel = 0; },
    reanudar() { if (!animado) { animado = true; despertar(); } },
    avanzar(s) { for (let r = s; r > 0; r -= 0.016) paso(0.016); pintar(); },
    girar(a) { gBase += a; despertar(); },
    info() { return { llamadas: renderer.info.render.calls, triangulos: renderer.info.render.triangles }; },
    destruir() {
      destruido = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', enVer); canvas.removeEventListener('webglcontextlost', enPerder); ev.forEach(([n, f]) => canvas.removeEventListener(n, f));
      escena.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); if (o.isInstancedMesh) o.dispose(); }); amb.dispose(); sala.dispose(); sol.shadow.dispose(); renderer.dispose();
    }
  };
}
export { montar };
