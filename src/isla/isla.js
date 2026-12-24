import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Vector2, Vector3, ShapePath, ExtrudeGeometry, MeshBasicMaterial, Color,
  DirectionalLight, HemisphereLight, PointLight, PCFShadowMap, NoToneMapping, LinearSRGBColorSpace, DoubleSide, Raycaster
} from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import LETRAS from './letras.json';
import { sembrar, mover, unir } from './util.js';
import { suelo, plato, oro, arena, hojaPlatano, palmera, casita } from './paisaje.js';
import { cerro, pargo, patacones, limon, pipa, chile } from './comida.js';
import { entorno, cielo, mar, material, conSalida } from './mar.js';

/* ---------- letras: cara de marfil y canto dorado, más finas que la fuente original ---------- */
const FINO = 0.012; // cuánto se adelgaza el trazo
function letra(ch, H, poco) {
  const d = LETRAS[ch], sp = new ShapePath();
  d.d.forEach((o) => (o[0] === 'M' ? sp.moveTo(o[1], o[2]) : o[0] === 'L' ? sp.lineTo(o[1], o[2]) : o[0] === 'Q' ? sp.quadraticCurveTo(o[1], o[2], o[3], o[4]) : sp.bezierCurveTo(o[1], o[2], o[3], o[4], o[5], o[6])));
  const k = H / LETRAS.cap, B = 0.02;
  let g = new ExtrudeGeometry(sp.toShapes(false), { depth: 0.13 / k, bevelEnabled: true, bevelThickness: B / k, bevelSize: B / k, bevelOffset: -(B + FINO) / k, bevelSegments: poco ? 2 : 3, curveSegments: poco ? 6 : 10 });
  g.scale(k, k, k); g = toCreasedNormals(g, 0.7); g.computeBoundingBox();
  /* la cara lleva una curva suave de arriba a abajo: el promedio del bisel le dejaba brillos en diagonal */
  const n = g.attributes.normal, q = g.attributes.position; g.groups.filter((c) => c.materialIndex === 0).forEach((c) => { for (let i = c.start; i < c.start + c.count; i++) { const y = q.getY(i) / H * 0.22; n.setXYZ(i, 0, y, q.getZ(i) > 0.065 ? 0.98 : -0.98); }; });
  const b = g.boundingBox, w = b.max.x - b.min.x; g.translate(-(b.min.x + b.max.x) / 2, -H / 2, -0.065);
  return { g, w };
}

/* vaivén del mar en calma: solo mueve lo que flota */
const vaiven = (x, z, t) => 0.028 * Math.sin(0.5 * x + 0.3 * z + 0.75 * t) + 0.016 * Math.sin(-0.8 * x + 0.9 * z + 0.52 * t + 1);

function montar(canvas, opciones = {}) {
  if (!canvas) return null;
  let renderer;
  try { renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
  if (!renderer.getContext()) return null;
  sembrar(7);
  const poco = canvas.clientWidth < 760, seg = poco ? 96 : 160;
  renderer.outputColorSpace = LinearSRGBColorSpace; renderer.toneMapping = NoToneMapping; // el paso a pantalla va en cada material: ver salida() en mar.js
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.setClearColor(0, 0);

  const escena = new Scene(), camara = new PerspectiveCamera(30, 1, 1, 80);
  const amb = entorno(renderer); escena.environment = amb.texture; escena.environmentIntensity = 0.55;
  escena.add(new HemisphereLight('#5A6BB8', '#3A2418', 0.55));
  /* clave: última luz del sol, baja y de lado; contra: el sol mismo, detrás de la isla */
  const clave = new DirectionalLight('#FFB878', 3.4), contra = new DirectionalLight('#FF7434', 2.8); clave.castShadow = true;
  clave.shadow.mapSize.setScalar(poco ? 1024 : 2048); Object.assign(clave.shadow.camera, { left: -4.6, right: 4.6, top: 4.6, bottom: -4.6, near: 1, far: 24 }); clave.shadow.bias = -0.0005; clave.shadow.normalBias = 0.025; clave.shadow.radius = 4;
  escena.add(clave, clave.target, contra, contra.target);

  const uT = { value: 0 }, cie = cielo(uT); escena.add(cie);
  const agua = mar(uT, cie.userData.u, opciones.colorAgua || '#0B5570', poco ? 0.4 : 0.5); escena.add(agua.malla);

  /* materiales */
  const M = (o) => material({ vertexColors: true, ...o });
  const mate = M({ roughness: 0.82 }), satinado = M({ roughness: 0.42 }), brillo = M({ roughness: 0.24 }), hojas = M({ roughness: 0.78, side: DoubleSide }), porcelana = M({ roughness: 0.16 }), dorado = M({ roughness: 0.28, metalness: 1 });
  const malla = (g, m) => { const o = new Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };

  /* isla: todo lo quieto va unido por material, para gastar pocas llamadas de dibujo */
  const isla = new Group(), giro = new Group(); isla.add(giro); escena.add(isla);
  const en = (g, x, z, o = {}) => mover(g, { p: [x, o.y ?? suelo(x, z) - 0.02, z], r: o.r, s: o.s });
  const tapados = []; // desde el agua el plato los esconde: no se dibujan en el reflejo
  const servir = (...l) => { giro.add(...l); tapados.push(...l); };
  giro.add(malla(plato(seg), porcelana), malla(oro(seg), dorado)); servir(malla(arena(poco), mate), malla(hojaPlatano(), hojas));
  const arroz = cerro(poco); arroz.grupo.position.set(-0.15, 0.3, -0.75); giro.add(arroz.grupo); tapados.push(...arroz.granos);

  const p1 = palmera([[0, 0, 0], [0.1, 0.9, 0], [0.02, 2.0, 0], [-0.32, 3.05, 0.03]], 0.125, 1.5, poco), p2 = palmera([[0, 0, 0], [0.12, 0.7, 0], [0.42, 1.45, 0], [0.92, 2.1, 0]], 0.1, 1.2, true);
  const copas = [[p1, -1.6, -0.75, 0.2], [p2, -1.35, -1.35, 0.5]].map(([p, x, z, ry]) => { const g = new Group(), c = malla(p.copa, hojas); g.add(malla(p.tronco, mate), c); c.position.copy(p.punta); g.position.set(x, suelo(x, z) - 0.04, z); g.rotation.y = ry; giro.add(g); return c; });

  const ca = casita(), oc = { r: [0, -0.3, 0], s: 1.08 };
  giro.add(malla(en(ca.casa, 1.5, -0.5, oc), M({ roughness: 0.7 })), new Mesh(en(ca.luz, 1.5, -0.5, oc), conSalida(new MeshBasicMaterial({ vertexColors: true, color: new Color(1.75, 1.0, 0.42) }))));
  if (!poco) { const farol = new PointLight('#FF9A45', 2.2, 2.6, 1.8); farol.position.set(1.28, 1.05, 0.35); giro.add(farol); }

  const pez = pargo(); pez.position.set(0.02, 0.68, 1.38); pez.rotation.set(-0.5, -0.1, 0.06); pez.scale.setScalar(1.17); servir(pez);
  servir(malla(unir([en(patacones(), -2.1, 0.78, { r: [0.02, 0.4, 0], s: 1.02 }), en(patacones(), 1.5, -2.05, { r: [0, 2.6, 0], s: 0.9 })]), satinado));
  giro.add(malla(unir([
    en(pipa(), 2.2, 0.95, { r: [0, 0.4, -0.04], s: 0.82, y: 0.17 }),
    en(limon(0.36, false), -1.42, 2.16, { y: 0.5, r: [-0.5, 0.3, 0.2] }), en(limon(0.38, true), -0.82, 2.5, { y: 0.27, r: [-0.35, -0.2, 0.04] }), en(limon(0.4, false), 0.1, -2.5, { y: 0.5, r: [0.45, 0.1, 0] }),
    en(chile('#A8280E', '#D8641A'), 1.45, 2.14, { y: 0.24, r: [0.12, 0.5, -0.42], s: 0.6 })
  ]), brillo));

  /* letras */
  const PAL = 'CARIBBEAN', geos = {}, letras = [], marfil = material({ color: '#F4E8D0', roughness: 0.6 }), canto = material({ color: '#D49A3A', roughness: 0.3, metalness: 1 });
  for (const ch of PAL) {
    const d = geos[ch] || (geos[ch] = letra(ch, 1.3, poco)), m = new Mesh(d.g, [marfil, canto]);
    m.userData.i = letras.length; escena.add(m); letras.push({ m, w: d.w, x: 0, z: 0, esc: 1, alza: 0 });
  }

  /* encuadre. Celular: isla al centro y la palabra en dos líneas. Escritorio: todo cabe en el 60 % derecho,
     a la izquierda va el texto y abajo quedan libres CONTROLES px */
  const CONTROLES = 60;
  let W = 0, H = 0, pr = 1, tope = 2, ppu = 90, retrato = false; const base = new Vector3(), mira = new Vector3();
  const pie = () => { const k = renderer.getPixelRatio(); cie.userData.u.uAlto.value = H * k; agua.u.uPie.value.set((retrato ? 0.12 * ppu : 8) * k, (retrato ? 1.05 * ppu : CONTROLES + 0.55 * ppu) * k); };
  function encuadrar() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; if (w === W && h === H) return false; W = w; H = h;
    /* tope de 2 y de unos 3,2 millones de píxeles: en pantallas grandes la GPU integrada no da para más */
    pr = Math.min(window.devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(3.2e6 / (w * h))), tope); renderer.setPixelRatio(pr); renderer.setSize(w, h, false); retrato = w < 900;
    const D = 23, ang = retrato ? 0.42 : 0.33;
    ppu = retrato ? Math.min(w / 7.75, 96) : Math.min(w * 0.57 / 8.7, (h - CONTROLES) / 6.5);
    camara.fov = 2 * Math.atan(h / (2 * ppu * D)) * 180 / Math.PI; camara.aspect = w / h;
    mira.set(0, 0, 3); base.set(0, Math.sin(ang) * D, 3 + Math.cos(ang) * D);
    /* el punto "mira" cae a esta distancia del borde inferior y del izquierdo */
    const bajo = retrato ? 2.0 * ppu : CONTROLES + 0.42 * ppu, centro = retrato ? w / 2 : w * 0.7;
    camara.setViewOffset(w, h, w / 2 - centro, -(h / 2 - bajo), w, h); camara.updateProjectionMatrix(); pie();
    const iz = retrato ? -4.6 : -1.75, ie = retrato ? 0.98 : 1.12;
    isla.position.set(0, 0.1, iz); isla.scale.setScalar(ie); agua.u.uI.value.set(0, iz, 2.1 * ie);
    const s = cie.userData.u; s.uSol.value.set(retrato ? 0.55 : 0.6, retrato ? 1.75 : 2.1, retrato ? 1.35 : 1.7); s.uAbre.value.set(retrato ? 4.6 : 5.8, retrato ? 3.4 : 3.4);
    clave.target.position.set(0, 0.6, iz); clave.position.set(-8, 6.2, iz + 5.2); contra.target.position.set(0, 0, iz); contra.position.set(2.5, 4.2, iz - 9);
    const filas = retrato ? [[0, 5, 0.1, 0.88, 0.15], [5, 9, 3.35, 0.88, 0.15]] : [[0, 9, 3.2, 0.62, 0.13]];
    filas.forEach(([a, b, z, e, sep]) => {
      let t = -sep; for (let i = a; i < b; i++) t += letras[i].w * e + sep;
      let x = -t / 2; for (let i = a; i < b; i++) { const L = letras[i]; L.esc = e; L.x = x + L.w * e / 2; L.z = z; x += L.w * e + sep; L.m.scale.setScalar(e); }
    });
    return true;
  }

  /* estado */
  let lento = 0, t = 0, animado = !opciones.quieto, visible = true, destruido = false, raf = 0, ant = 0, sucio = true, listo = false, turno = 0;
  let gBase = -0.04, gVel = 0, arr = null, px = 0, py = 0, cx = 0, cy = 0, sobre = -1, puntero = null;
  const rayo = new Raycaster(), nd = new Vector2();

  function paso(dt) { t += dt; uT.value = t; const k = 1 - Math.exp(-dt * 4); letras.forEach((L, i) => { L.alza += ((i === sobre ? 1 : 0) - L.alza) * k; }); }
  function colocar() {
    letras.forEach((L, i) => {
      L.m.position.set(L.x, vaiven(L.x, L.z, t) + 0.6 * L.esc + 0.1 * L.alza, L.z);
      L.m.rotation.set(-0.13 + 0.012 * Math.sin(t * 0.6 + i * 0.7) - 0.05 * L.alza, 0, 0.01 * Math.sin(t * 0.5 + i * 1.1));
    });
    copas.forEach((c, i) => c.rotation.set(0.018 * Math.sin(t * 0.9 + i), 0.02 * Math.sin(t * 0.55 + i), 0.02 * Math.sin(t * 0.7 + 1 + i)));
    isla.position.y = 0.2 + 0.5 * vaiven(0, isla.position.z, t); isla.rotation.set(0.035 + 0.006 * Math.sin(t * 0.5), 0, 0.007 * Math.sin(t * 0.42 + 1));
    giro.rotation.y = gBase + 0.16 * Math.sin(t * 0.16);
    camara.position.set(base.x + cx * 0.9, base.y - cy * 0.45, base.z); camara.lookAt(mira);
  }
  /* sombras y reflejo se turnan entre cuadros: todo se mueve lento y no se nota */
  function pintar(todo) {
    colocar(); turno = (turno + 1) % 4;
    if (todo || turno === 1) renderer.shadowMap.needsUpdate = true;
    if (todo || turno % 2 === 0) agua.reflejar(renderer, escena, camara, tapados);
    renderer.render(escena, camara); sucio = false;
  }
  function bucle(ms) {
    raf = 0; if (destruido || !listo || !visible || document.hidden) return;
    const real = ms - ant, dt = Math.min(0.05, real / 1000 || 0.016); ant = ms;
    /* si el equipo no da abasto, baja la resolución por pasos */
    if (animado && real < 1000 && (lento += real > 30 ? 1 : -0.5) > 30 && pr > 1) { tope = pr = Math.max(1, pr - 0.25); renderer.setPixelRatio(pr); pie(); lento = 0; } if (lento < 0) lento = 0;
    if (encuadrar()) sucio = true;
    if (!arr && Math.abs(gVel) > 0.002) { gBase += gVel * dt; gVel *= Math.exp(-dt * 2.2); sucio = true; }
    if (animado) { mirar(); paso(dt); const k = 1 - Math.exp(-dt * 2.5); cx += (px - cx) * k; cy += (py - cy) * k; sucio = true; }
    if (sucio) pintar(!animado);
    pedir();
  }
  const pedir = () => { if (!raf && listo && !destruido && visible && !document.hidden && (animado || arr || Math.abs(gVel) > 0.002 || sucio)) raf = requestAnimationFrame(bucle); };
  const despertar = () => { sucio = true; if (!raf) { ant = performance.now(); pedir(); } };

  /* puntero: arrastrar gira la isla; la letra señalada se asoma apenas */
  const mallas = letras.map((l) => l.m);
  function mirar() {
    if (!puntero || arr) return; const r = canvas.getBoundingClientRect(); nd.set((puntero.x - r.left) / r.width * 2 - 1, 1 - (puntero.y - r.top) / r.height * 2); puntero = null;
    rayo.setFromCamera(nd, camara); const h = rayo.intersectObjects(mallas, false)[0]; sobre = h ? h.object.userData.i : -1;
  }
  const enMover = (e) => {
    const r = canvas.getBoundingClientRect(); if (e.pointerType === 'mouse') { px = (e.clientX - r.left) / r.width * 2 - 1; py = (e.clientY - r.top) / r.height * 2 - 1; }
    if (arr && e.pointerId === arr.id) { const d = e.clientX - arr.x; arr.x = e.clientX; const g = d / Math.max(260, r.width * (retrato ? 0.5 : 0.22)); gBase += g; const n = performance.now(); gVel = gVel * 0.6 + 0.4 * g / Math.max(0.008, (n - arr.t) / 1000); arr.t = n; despertar(); }
    else if (e.pointerType === 'mouse') puntero = { x: e.clientX, y: e.clientY };
  };
  const enBajar = (e) => { if (e.button) return; arr = { id: e.pointerId, x: e.clientX, t: performance.now() }; gVel = 0; try { canvas.setPointerCapture(e.pointerId); } catch (_) {} canvas.style.cursor = 'grabbing'; despertar(); };
  const enSoltar = () => { if (!arr) return; const a = arr; arr = null; canvas.style.cursor = 'grab'; gVel = Math.max(-3, Math.min(3, gVel)); if (!animado || performance.now() - a.t > 90) gVel = 0; despertar(); };
  const enSalir = () => { px = py = 0; sobre = -1; puntero = null; };
  canvas.style.touchAction = 'pan-y'; canvas.style.cursor = 'grab';
  const ev = [['pointermove', enMover], ['pointerdown', enBajar], ['pointerup', enSoltar], ['pointercancel', enSoltar], ['pointerleave', enSalir]]; ev.forEach(([n, f]) => canvas.addEventListener(n, f));
  const ro = new ResizeObserver(() => { sucio = true; if (listo && visible && encuadrar()) pintar(true); }); ro.observe(canvas);
  const io = new IntersectionObserver((l) => { visible = l[l.length - 1].isIntersecting; if (visible) despertar(); }); io.observe(canvas);
  const enVer = () => { if (!document.hidden) despertar(); }; document.addEventListener('visibilitychange', enVer);
  const enPerder = (e) => { e.preventDefault(); if (opciones.alPerder) opciones.alPerder(); }; canvas.addEventListener('webglcontextlost', enPerder);

  /* los programas se compilan sin congelar la página; al estar listos, la escena entra con un fundido */
  const abrir = () => { if (listo || destruido) return; listo = true; canvas.dataset.lista = ''; pintar(true); despertar(); canvas.style.transition = opciones.quieto ? '' : 'opacity .9s ease-out'; canvas.style.opacity = ''; };
  encuadrar(); colocar(); canvas.style.opacity = '0'; renderer.compileAsync(escena, camara).then(abrir, abrir);

  return {
    pausar() { animado = false; gVel = 0; },
    reanudar() { if (!animado) { animado = true; despertar(); } },
    avanzar(s) { paso(s); if (listo) pintar(true); },
    girar(a) { gBase += a; despertar(); },
    info() { return { llamadas: renderer.info.render.calls, triangulos: renderer.info.render.triangles }; },
    destruir() {
      destruido = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', enVer); canvas.removeEventListener('webglcontextlost', enPerder); ev.forEach(([n, f]) => canvas.removeEventListener(n, f));
      escena.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        for (const m of [o.material].flat()) if (m) { if (m.map) m.map.dispose(); if (m.bumpMap) m.bumpMap.dispose(); m.dispose(); }
        if (o.isInstancedMesh) o.dispose();
      });
      agua.soltar(); amb.dispose(); clave.shadow.dispose(); renderer.dispose();
    }
  };
}
export { montar };
