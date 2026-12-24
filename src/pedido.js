// Pedido: se arma desde el menú y se envía por WhatsApp.
// Los nombres y precios se leen del HTML, que sale de src/datos/menu.js.
const WHATSAPP = 'https://wa.me/50671517588?text=';
const GUARDADO = 'pedido-caribbean';

export const colones = (n) => '₡' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

// lineas: [{ nombre, precio, cantidad }]
export const totalDe = (lineas) => lineas.reduce((t, l) => t + l.precio * l.cantidad, 0);

export function mensaje(lineas, nota = '') {
  const detalle = nota.trim();
  return [
    'Hola, quiero hacer este pedido:',
    ...lineas.map((l) => `${l.cantidad} x ${l.nombre} (${colones(l.precio)} c/u): ${colones(l.precio * l.cantidad)}`),
    `Total: ${colones(totalDe(lineas))} (sin impuesto ni servicio)`,
    ...(detalle ? [`Detalles: ${detalle}`] : [])
  ].join('\n');
}

export function prenderPedido() {
  const $ = (id) => document.getElementById(id);
  const barra = $('barra-pedido'), dialogo = $('pedido'), lista = $('pedido-lista'), nota = $('pedido-nota'), enviar = $('pedido-enviar');
  const platos = new Map(); // clave -> { nombre, precio, boton }
  let cantidades = new Map();

  document.querySelectorAll('[data-plato-menu]').forEach((e) => {
    const nombre = e.dataset.platoMenu, precio = Number(e.dataset.precio), clave = `${nombre}|${precio}`;
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'agregar';
    boton.append(document.createElement('span'));
    boton.addEventListener('click', () => cambiar(clave, 1));
    e.append(boton);
    platos.set(clave, { nombre, precio, boton });
  });
  // Los platos destacados suman al mismo pedido.
  const atajos = [...document.querySelectorAll('[data-pedir]')].filter((b) => platos.has(b.dataset.pedir));
  atajos.forEach((b) => {
    b.dataset.texto = b.textContent;
    b.addEventListener('click', () => cambiar(b.dataset.pedir, 1));
  });

  // Dura lo que dure la pestaña: así no se pierde al volver de WhatsApp.
  try {
    const previo = JSON.parse(sessionStorage.getItem(GUARDADO));
    if (previo) {
      cantidades = new Map(previo.platos.filter(([k, n]) => platos.has(k) && Number.isInteger(n) && n > 0));
      nota.value = previo.nota;
    }
  } catch { /* sin almacenamiento, el pedido vive solo en memoria */ }
  const guardar = () => {
    try { sessionStorage.setItem(GUARDADO, JSON.stringify({ platos: [...cantidades], nota: nota.value })); } catch { /* igual funciona */ }
  };

  const lineas = () => [...cantidades].map(([clave, cantidad]) => ({ clave, cantidad, nombre: platos.get(clave).nombre, precio: platos.get(clave).precio }));
  const enlazar = () => { enviar.href = WHATSAPP + encodeURIComponent(mensaje(lineas(), nota.value)); };

  function cambiar(clave, d) {
    const n = (cantidades.get(clave) || 0) + d;
    if (n > 0) cantidades.set(clave, n); else cantidades.delete(clave);
    guardar();
    pintar();
  }

  function botonFila(signo, etiqueta, clave, d) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cantidad';
    b.textContent = signo;
    b.setAttribute('aria-label', etiqueta);
    b.dataset.foco = `${clave}|${d}`;
    b.addEventListener('click', () => cambiar(clave, d));
    return b;
  }

  function pintar() {
    const l = lineas();
    platos.forEach(({ nombre, precio, boton }, clave) => {
      const n = cantidades.get(clave) || 0;
      boton.firstChild.textContent = n || '+';
      boton.classList.toggle('agregar--con', n > 0);
      boton.setAttribute('aria-label', `Agregar ${nombre}, ${colones(precio)}${n ? `. Llevás ${n}` : ''}`);
    });
    atajos.forEach((b) => {
      const n = cantidades.get(b.dataset.pedir);
      b.textContent = b.dataset.texto + (n ? ('corto' in b.dataset ? ` (${n})` : ` (llevás ${n})`) : '');
    });

    const foco = lista.contains(document.activeElement) ? document.activeElement.dataset.foco : null;
    lista.replaceChildren(...l.map((x) => {
      const li = document.createElement('li'), texto = document.createElement('span'), sub = document.createElement('b'), num = document.createElement('span');
      sub.textContent = colones(x.precio * x.cantidad);
      texto.className = 'pedido__plato';
      texto.append(x.nombre, sub);
      num.className = 'pedido__numero';
      num.textContent = x.cantidad;
      li.append(texto, botonFila('−', `Quitar uno: ${x.nombre}`, x.clave, -1), num, botonFila('+', `Agregar uno: ${x.nombre}`, x.clave, 1));
      return li;
    }));
    if (foco) ([...lista.querySelectorAll('button')].find((b) => b.dataset.foco === foco) || $('pedido-cerrar')).focus();

    const cuantos = l.reduce((t, x) => t + x.cantidad, 0), total = colones(totalDe(l));
    $('pedido-total').textContent = total;
    $('barra-pedido-texto').textContent = cuantos ? `${cuantos} en tu pedido: ${total}` : '';
    barra.classList.toggle('es-visible', cuantos > 0);
    document.body.classList.toggle('con-pedido', cuantos > 0);
    enlazar();
    if (!cuantos && dialogo.open) dialogo.close();
  }

  $('barra-pedido-ver').addEventListener('click', () => dialogo.showModal());
  $('pedido-cerrar').addEventListener('click', () => dialogo.close());
  $('pedido-vaciar').addEventListener('click', () => { cantidades.clear(); nota.value = ''; guardar(); pintar(); });
  dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close(); }); // toque fuera del panel
  nota.addEventListener('input', () => { guardar(); enlazar(); });

  pintar();
}
