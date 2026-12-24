import {
  Color, Vector2, Vector3, Matrix4, Quaternion, Euler, BufferGeometry, Float32BufferAttribute, Shape, ExtrudeGeometry
} from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/* ---------- azar repetible: la isla sale igual siempre ---------- */
let semilla = 7;
export const sembrar = (n) => { semilla = n; };
export const azar = () => { semilla = (semilla * 16807) % 2147483647; return (semilla - 1) / 2147483646; };
export const entre = (a, b) => a + (b - a) * azar();
export const ruido = (x, y, z) => Math.sin(x * 2.3 + z * 1.7) * 0.5 + Math.sin(y * 3.1 - x * 1.9 + 2) * 0.3 + Math.sin(z * 4.3 + y * 2.2 + x) * 0.2;
export const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const suave = (a, b, x) => { const k = lim((x - a) / (b - a)); return k * k * (3 - 2 * k); };
/* leer un color de texto es lento y se hace por vértice: se guarda ya leído */
const tonos = new Map(), tono = (c) => { if (c.isColor) return c; let t = tonos.get(c); if (!t) tonos.set(c, t = new Color(c)); return t; };
export const mezcla = (a, b, k) => new Color().lerpColors(tono(a), tono(b), lim(k));

/* ---------- piezas: posición, normal y color por vértice, listas para unirse ---------- */
export function pieza(g, color, o = {}) {
  const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position, n = p.count, a = new Float32Array(n * 3);
  if (o.plano) q.computeVertexNormals();
  for (let i = 0; i < n; i++) {
    const c = tono(typeof color === 'function' ? color(p.getX(i), p.getY(i), p.getZ(i), i) : color);
    a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b;
  }
  const r = new BufferGeometry();
  r.setAttribute('position', p); r.setAttribute('normal', q.attributes.normal); r.setAttribute('color', new Float32BufferAttribute(a, 3));
  return mover(r, o);
}
export function mover(g, o) {
  const s = o.s === undefined ? [1, 1, 1] : Array.isArray(o.s) ? o.s : [o.s, o.s, o.s];
  g.applyMatrix4(new Matrix4().compose(new Vector3(...(o.p || [0, 0, 0])), new Quaternion().setFromEuler(new Euler(...(o.r || [0, 0, 0]))), new Vector3(...s)));
  return g;
}
export const unir = (l) => mergeGeometries(l.flat(9), false);
export const caja = (w, h, d, r = 0.012) => new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const v2 = (l) => l.map((p) => new Vector2(p[0], p[1]));
export function forma(pts) { const s = new Shape(); pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]))); s.closePath(); return s; }
export const extruir = (s, d, b = 0.02, seg = 2, curva = 10) => new ExtrudeGeometry(s, { depth: d, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: seg, curveSegments: curva });
export function deformar(g, f) {
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  const q = mergeVertices(g, 1e-4), p = q.attributes.position, v = new Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v); p.setXYZ(i, v.x, v.y, v.z); }
  q.computeVertexNormals(); return q;
}
/* superficie por cuadrícula: f(i/nu, j/nv) devuelve [x, y, z] */
export function malla2(nu, nv, f, uv) {
  const pos = [], uvs = [], idx = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    pos.push(...f(i / nu, j / nv)); if (uv) uvs.push(...uv(i / nu, j / nv));
    if (i < nu && j < nv) { const p = i * (nv + 1) + j; idx.push(p, p + nv + 1, p + 1, p + 1, p + nv + 1, p + nv + 2); }
  }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); if (uv) g.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
