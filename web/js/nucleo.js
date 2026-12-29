// Lo que comparten todas las pantallas: DOM, datos, avisos, menús y diálogos.
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const uid = () => crypto.randomUUID().replaceAll('-', '').slice(0, 12);
export const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const sign = n => (n < 0 ? '−' + -n : '+' + n);
export const mod = v => Math.floor((v - 10) / 2);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const num = v => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 }).format(v);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const byName = (a, b) => a.name.localeCompare(b.name, 'es', { numeric: true });
export const debounce = (f, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms); }; };

export function h(tag, attrs, ...kids) {
  if (attrs == null || typeof attrs !== 'object' || attrs.nodeType || Array.isArray(attrs)) { kids.unshift(attrs); attrs = {}; }
  const [t, ...cls] = tag.split('.');
  const e = document.createElement(t || 'div');
  if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className += (e.className ? ' ' : '') + v;
    else if (k === 'style' && typeof v === 'object') for (const [p, x] of Object.entries(v)) p.startsWith('--') ? e.style.setProperty(p, x) : (e.style[p] = x);
    else if (['value', 'checked', 'selected', 'disabled', 'innerHTML', 'indeterminate'].includes(k)) e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(9).filter(x => x != null && x !== false && x !== '').map(x => x.nodeType ? x : String(x)));
  return e;
}

const P = {
  mesa: 'M12 2l9 5v10l-9 5-9-5V7zM12 2l-5 6h10zM7 8l5 9 5-9M3 7l4 1M21 7l-4 1M12 17v5M3 17l9 0M21 17l-9 0',
  mapa: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',
  personajes: 'M12 2l8 3v6c0 5-3.4 9-8 11-4.600-2-8-6-8-11V5zM12 2v20M4 11h16',
  mundo: 'M4 4h6a2 2 0 012 2v14a2 2 0 00-2-2H4zM20 4h-6a2 2 0 00-2 2v14a2 2 0 012-2h6z',
  conexiones: 'M6 9a3 3 0 100-6 3 3 0 000 6zM18 12a3 3 0 100-6 3 3 0 000 6zM9 21a3 3 0 100-6 3 3 0 000 6zM8.800 7l6.400 1.500M7 9l1.500 6M16 11.500l-5 4.500',
  documentos: 'M20 3c-7 1-12 6-14 14l-2 4M6 17c6 0 9-2 11-6h-4c4-1 6-4 7-8',
  hojas: 'M3 4h18v16H3zM3 9h18M3 14.500h18M9 4v16M15 4v16',
  bestiario: 'M5 13a7 8 0 1114 0c0 2-1 3-2 4v3H7v-3c-1-1-2-2-2-4zM9 13.500a1 1 0 100-3 1 1 0 000 3zM15 13.500a1 1 0 100-3 1 1 0 000 3zM10 20v-3M14 20v-3M12 14l-1 2h2z',
  arsenal: 'M20 3l-1 5-9 9-3-3 9-9zM5 12l7 7M8.500 15.500L4 20M3 19l2 2',
  conjuros: 'M12 3c1 4 5 5 5 10a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-5 1-9zM6 21h12',
  reglas: 'M6 3h12a2 2 0 012 2v2h-4M16 5v13a3 3 0 01-3 3H6a3 3 0 003-3V5a2 2 0 00-4 0v2h4M12 9h1M12 13h1',
  azar: 'M3 7h4l10 10h4M18 14l3 3-3 3M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3',
  dados: 'M4 8l8-5 8 5v8l-8 5-8-5zM4 8l8 5 8-5M12 13v8',
  temas: 'M12 3a9 9 0 100 18c2 0 2-1.500 1.500-2.500-.8-1.500.3-3 2-3H18a3 3 0 003-3c0-5.500-4-9.500-9-9.500zM7.500 12a1 1 0 100-2 1 1 0 000 2zM11 8a1 1 0 100-2 1 1 0 000 2zM15.500 9a1 1 0 100-2 1 1 0 000 2z',
  buscar: 'M10.500 17a6.500 6.500 0 100-13 6.500 6.500 0 000 13zM15.500 15.500L21 21',
  mas: 'M12 5v14M5 12h14', menos: 'M5 12h14', x: 'M6 6l12 12M18 6L6 18', ok: 'M5 13l4 4L19 7',
  basura: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6', editar: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  copiar: 'M8 8h12v12H8zM16 8V4H4v12h4', ojo: 'M2 12c3-5 6-7 10-7s7 2 10 7c-3 5-6 7-10 7s-7-2-10-7zM12 15a3 3 0 100-6 3 3 0 000 6z',
  ojono: 'M3 3l18 18M6 7c-1.500 1.200-2.800 2.800-4 5 3 5 6 7 10 7 1.700 0 3.200-.4 4.700-1.200M10 5.200A10 10 0 0112 5c4 0 7 2 10 7-.8 1.300-1.600 2.400-2.500 3.300',
  puntos: 'M5 12h.01M12 12h.01M19 12h.01', izq: 'M15 5l-7 7 7 7', der: 'M9 5l7 7-7 7', abajo: 'M5 9l7 7 7-7', subir: 'M12 20V5M6 11l6-6 6 6', bajar: 'M12 4v15M6 13l6 6 6-6',
  refrescar: 'M20 11a8 8 0 00-14-4L3 10M3 4v6h6M4 13a8 8 0 0014 4l3-3M21 20v-6h-6', enlace: 'M10 14a4 4 0 006 0l3-3a4 4 0 00-6-6l-1 1M14 10a4 4 0 00-6 0l-3 3a4 4 0 006 6l1-1',
  imagen: 'M3 5h18v14H3zM3 16l5-5 5 5 3-3 5 4M15 10h.01', pantalla: 'M3 4h18v12H3zM8 21h8M12 16v5', corazon: 'M12 20C5 15 3 12 3 8.500A4.500 4.500 0 0112 7a4.500 4.500 0 019 1.500C21 12 19 15 12 20z',
  mano: 'M5 3l14 8-6 2-3 6z', regla: 'M3 16L16 3l5 5L8 21zM7 12l2 2M10 9l3 3M13 6l2 2', niebla: 'M7 15a4 4 0 010-8 5 5 0 019.500 1A3.500 3.500 0 0117 15zM5 19h10M18 19h1', pincel: 'M20 4L10 14M10 14c-3-1-5 1-5 3s-1 3-2 3c4 1 8 0 8-4z',
  lapiz: 'M4 20l1-4L16 5l3 3L8 19z', plantilla: 'M4 19L12 4l8 15a16 16 0 01-16 0z', borrar: 'M8 20h12M5 15L14 6l5 5-8 8H8z', centro: 'M12 3v5M12 16v5M3 12h5M16 12h5M12 13a1 1 0 100-2 1 1 0 000 2z',
  bajarA: 'M12 4v11M7 11l5 5 5-5M4 20h16', subirA: 'M12 16V5M7 9l5-5 5 5M4 20h16', estrella: 'M12 3l2.700 6 6.300.6-4.800 4.300 1.500 6.300L12 17l-5.700 3.200 1.500-6.300L3 9.600 9.300 9z', ampliar: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  deshacer: 'M4 9h10a6 6 0 010 12H8M4 9l5-5M4 9l5 5', rehacer: 'M20 9H10a6 6 0 000 12h6M20 9l-5-5M20 9l-5 5', persona: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-5 3.500-7 8-7s8 2 8 7', enemigo: 'M12 3l3 5 5-1-2 5 3 4-5 1-1 4-3-3-3 3-1-4-5-1 3-4-2-5 5 1z',
};
export const icon = (n, size) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ico'); s.setAttribute('aria-hidden', 'true');
  if (size) s.style.fontSize = size + 'px';
  s.innerHTML = `<path d="${P[n] || ''}"/>`;
  return s;
};
/** Botón de solo icono: el nombre va al lector de pantalla y al pasar el ratón. */
export const ib = (n, label, onclick, extra = {}) => h('button.ib', { type: 'button', 'aria-label': label, title: label, onclick, ...extra }, icon(n));
export const btn = (label, onclick, extra = {}, ic) => h('button.btn', { type: 'button', onclick, ...extra }, ic && icon(ic), label);

// ------------------------------------------------------------------ servidor
const ME = uid();
export async function api(path, { method = 'POST', body, type, raw } = {}) {
  const bin = body instanceof Blob || body instanceof ArrayBuffer || typeof body === 'string';
  let r;
  try {
    r = await fetch('/api/' + path, { method, headers: { 'X-Cliente': ME, ...(body != null && { 'Content-Type': type || (bin ? body.type || 'application/octet-stream' : 'application/json') }) }, body: body == null ? undefined : bin ? body : JSON.stringify(body) });
  } catch { throw new Error('El programa no responde. ¿Sigue abierta su ventana?'); }
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'No ha funcionado');
  return raw ? r.blob() : r.json();
}

// --------------------------------------------------------------------- datos
export const LIB = new Set(['campaigns', 'creatures', 'items', 'tables', 'settings']);
export const S = { c: null, lib: {}, data: {}, srd: { monsters: [], spells: [], magic: [], items: [], conditions: [] } };
const box = coll => (LIB.has(coll) ? S.lib : S.data);
const listeners = new Set();
export const onChange = f => { listeners.add(f); return () => listeners.delete(f); };
const emit = (coll, id, remote) => listeners.forEach(f => f(coll, id, remote));

export const list = coll => (box(coll)[coll] ||= []);
export const get = (coll, id) => list(coll).find(x => x.id === id);
export const camp = () => get('campaigns', S.c);

const pending = new Map();
let failing = null;
async function flush(key) {
  const p = pending.get(key);
  if (!p) return;
  clearTimeout(p.t);
  p.sending = true;
  try {
    const body = p.obj && JSON.stringify(p.obj);
    await api('e/' + key, { method: p.obj ? 'PUT' : 'DELETE', body, type: 'application/json' });
    if (pending.get(key) === p) pending.delete(key);
    if (failing) { failing.remove(); failing = null; }
  } catch (e) {
    if (pending.get(key) !== p) return;
    failing ||= toast('No se está guardando. Abre otra vez el programa y sigue: no se pierde nada.', { stay: true, bad: true });
    p.t = setTimeout(() => flush(key), 2000);
  }
}
const queue = (coll, id, obj, wait) => {
  const key = `${LIB.has(coll) ? '_' : S.c}/${coll}/${id}`;
  clearTimeout(pending.get(key)?.t);
  pending.set(key, { obj, t: setTimeout(() => flush(key), wait) });
};
addEventListener('beforeunload', e => { if (pending.size) { pending.forEach((_, k) => flush(k)); e.preventDefault(); } });
export const flushAll = () => Promise.all([...pending.keys()].map(flush));

/** Guarda en memoria al momento y en disco enseguida. */
export function save(coll, obj, { quiet = false, wait = 250 } = {}) {
  const l = list(coll), i = l.findIndex(x => x.id === obj.id);
  i < 0 ? l.push(obj) : (l[i] = obj);
  queue(coll, obj.id, obj, wait);
  if (!quiet) emit(coll, obj.id, false);
  return obj;
}
export function add(coll, obj) { return save(coll, { id: uid(), ...obj }, { wait: 0 }); }
export function del(coll, id, { undo = true } = {}) {
  const l = list(coll), i = l.findIndex(x => x.id === id);
  if (i < 0) return;
  const [x] = l.splice(i, 1);
  // los vínculos del elemento se van con él y vuelven con él
  const ties = ['campaigns', 'settings', 'links'].includes(coll) ? [] : list('links').filter(k => [k.a, k.b].includes(coll + ':' + id));
  ties.forEach(k => del('links', k.id, { undo: false }));
  queue(coll, id, null, 0);
  emit(coll, id, false);
  if (undo) toast(`${x.name || 'Elemento'}: borrado`, { action: 'Deshacer', run: () => { save(coll, x); ties.forEach(k => save('links', k)); } });
}

/** Vuelca lo nuevo sobre lo viejo sin cambiar los objetos: quien ya tenga uno en la mano ve lo último. */
export function into(old, fresh) {
  if (Array.isArray(old) && Array.isArray(fresh)) { const by = new Map(old.filter(x => x?.id).map(x => [x.id, x])); old.splice(0, old.length, ...fresh.map(x => (x?.id && by.has(x.id) ? into(by.get(x.id), x) : x))); return old; }
  if (!old || !fresh || typeof old !== 'object' || typeof fresh !== 'object' || Array.isArray(old) !== Array.isArray(fresh)) return fresh;
  for (const k of Object.keys(old)) if (!(k in fresh)) delete old[k];
  for (const k of Object.keys(fresh)) old[k] = into(old[k], fresh[k]);
  return old;
}
// Tras un corte (programa cerrado, portátil dormido) puede haber cambios que no llegaron
async function catchUp() {
  await flushAll();
  if (pending.size) return void setTimeout(catchUp, 2500);
  const c = S.c, [lib, data] = await Promise.all([api('all/_', { method: 'GET' }), c ? api('all/' + c, { method: 'GET' }) : {}]);
  if (pending.size || S.c !== c || JSON.stringify([lib, data]) === JSON.stringify([S.lib, S.data])) return;
  S.lib = lib; S.data = data; dispatchEvent(new Event('hashchange'));
}
function listen() {
  const es = new EventSource('/api/events'); let opened = false;
  es.onopen = () => { if (opened) catchUp().catch(console.error); opened = true; };
  es.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.by === ME || (m.c !== '_' && m.c !== S.c)) return;
    if (pending.has(`${m.c}/${m.coll}/${m.id}`)) return; // lo de aquí es posterior y está a punto de guardarse
    const l = list(m.coll), i = l.findIndex(x => x.id === m.id);
    if (m.obj) i < 0 ? l.push(m.obj) : into(l[i], m.obj); else if (i >= 0) l.splice(i, 1);
    emit(m.coll, m.id, true);
  };
}
export async function boot() {
  const [lib, srd] = await Promise.all([api('all/_', { method: 'GET' }), fetch('/data/srd.json').then(r => r.json())]);
  S.lib = lib; S.srd = srd;
  listen();
}
export async function openCampaign(id) {
  await flushAll();
  $$('#avisos .aviso').forEach(t => $('button', t) && t.remove()); // sus «Deshacer» son de la otra partida
  S.data = await api('all/' + id, { method: 'GET' });
  S.c = id;
}

// ------------------------------------------------------- avisos y diálogos
export function toast(text, { action, run, stay, bad } = {}) {
  let tray = $('#avisos');
  if (!tray) document.body.append(tray = h('div', { id: 'avisos', role: 'status', 'aria-live': 'polite' }));
  const t = h('div.aviso', { class: bad ? 'malo' : '' }, text, action && h('button.btn', { type: 'button', onclick: () => { t.remove(); run(); } }, action));
  tray.append(t);
  if (!stay) setTimeout(() => t.remove(), action ? 7000 : 4000);
  return t;
}
export const oops = e => { console.error(e); toast(e.message || 'No ha funcionado', { bad: true }); };

/** Diálogo modal. body(close) devuelve los nodos. */
export function dialog(title, body, { wide } = {}) {
  const d = h('dialog', { class: wide ? 'ancho' : '', 'aria-label': title });
  const close = () => { d.close(); };
  d.addEventListener('close', () => d.remove());
  d.addEventListener('mousedown', e => { if (e.target === d) close(); });
  d.append(h('div.dlg', h('header', h('h2', title), ib('x', 'Cerrar', close)), body(close)));
  document.body.append(d);
  d.showModal();
  ($('[autofocus]', d) || $('input:not([type=file]),textarea', d))?.focus();
  return d;
}
/** Pide uno o varios campos. fields: [{k, label, type, value, options, ph}] */
export function ask(title, fields, okLabel = 'Guardar') {
  return new Promise(done => {
    let out = null;
    const d = dialog(title, close => h('form', { onsubmit: e => {
      e.preventDefault();
      out = Object.fromEntries(fields.map((f, i) => { const el = e.target.elements['f' + i]; return [f.k, f.type === 'number' ? (el.value === '' ? null : +el.value) : f.type === 'checkbox' ? el.checked : el.value.trim()]; }));
      close();
    } }, fields.map((f, i) => field(f.label, input({ ...f, name: 'f' + i }))), h('footer', h('button.btn.pri', { type: 'submit' }, okLabel))));
    d.addEventListener('close', () => done(out));
  });
}
export function input(f) {
  const a = { name: f.name, value: f.value ?? '', placeholder: f.ph, required: f.required, list: f.list };
  if (f.oninput) a.oninput = e => f.oninput(f.type === 'number' ? (e.target.value === '' ? null : +e.target.value) : e.target.value, e.target);
  if (f.type === 'textarea') return h('textarea', { rows: f.rows || 4, ...a });
  if (f.type === 'select') return select(f.options, f.value, f.oninput, { name: f.name });
  if (f.type === 'checkbox') return h('input', { type: 'checkbox', name: f.name, checked: !!f.value });
  return h('input', { type: f.type || 'text', min: f.min, max: f.max, step: f.step, autocomplete: 'off', ...a });
}
export const field = (label, el, cls = '') => h('label.campo', { class: cls }, h('span', label), el);
export function select(options, value, oninput, attrs = {}) {
  return h('select', { ...attrs, onchange: oninput && (e => oninput(e.target.value, e.target)) }, options.map(o => {
    const [v, t] = Array.isArray(o) ? o : [o, o];
    return h('option', { value: v, selected: String(v) === String(value ?? '') }, t);
  }));
}
export function confirm(title, okLabel) {
  return new Promise(done => {
    let ok = false;
    const d = dialog(title, close => h('footer', btn('Cancelar', close), h('button.btn.mal', { type: 'button', onclick: () => { ok = true; close(); } }, okLabel)));
    d.addEventListener('close', () => done(ok));
  });
}

let openMenu = null;
/** items: [{label, icon, run, bad, on}] | null (separador) | nodo */
export function menu(at, items) {
  openMenu?.();
  const m = h('div.menu', { role: 'menu' }, items.filter(x => x !== false).map(i => i == null ? h('hr') : i.nodeType ? i
    : h('button', { type: 'button', role: 'menuitem', class: (i.bad ? 'malo ' : '') + (i.on ? 'on' : ''), onclick: () => { close(); i.run(); } }, i.icon && icon(i.icon), i.label)));
  m.addEventListener('click', e => e.target.closest('[data-cierra]') && close());
  const host = (at.nodeType ? at : document.elementFromPoint(at.x, at.y))?.closest?.('dialog') || document.body;
  host.append(m);
  const r = at.nodeType ? at.getBoundingClientRect() : { left: at.x, right: at.x, bottom: at.y, top: at.y };
  const b = m.getBoundingClientRect();
  m.style.left = clamp(r.left, 8, Math.max(8, innerWidth - b.width - 8)) + 'px';
  m.style.top = (r.bottom + b.height + 8 > innerHeight && r.top > b.height ? r.top - b.height - 4 : clamp(r.bottom + 4, 8, Math.max(8, innerHeight - b.height - 8))) + 'px';
  const out = e => { if (!m.contains(e.target)) close(); };
  const key = e => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); at.focus?.(); }
    if (!['ArrowDown', 'ArrowUp'].includes(e.key) || e.target.matches?.('input,select')) return;
    e.preventDefault();
    const all = $$('button', m), i = all.indexOf(document.activeElement);
    all[(i + (e.key === 'ArrowDown' ? 1 : all.length - 1 + (i < 0))) % all.length]?.focus();
  };
  const close = () => { m.remove(); removeEventListener('pointerdown', out, true); removeEventListener('keydown', key, true); openMenu = null; };
  openMenu = close;
  setTimeout(() => { addEventListener('pointerdown', out, true); });
  addEventListener('keydown', key, true);
  if (at.nodeType) $('button,input', m)?.focus({ preventScroll: true });
  return close;
}

export function pickFile(accept) {
  return new Promise(done => { const i = h('input', { type: 'file', accept }); i.onchange = () => done(i.files[0]); i.click(); });
}
/** Sube una imagen, reducida si es enorme. */
export async function upload(file, max = 4096) {
  if (!file?.type.startsWith('image/')) throw new Error('Elige una imagen');
  let blob = file;
  if (file.type !== 'image/gif') {
    const bmp = await createImageBitmap(file).catch(() => { throw new Error('No se puede leer esa imagen'); });
    if (Math.max(bmp.width, bmp.height) > max || !/png|jpeg/.test(file.type)) {
      const k = Math.min(1, max / Math.max(bmp.width, bmp.height)), cv = h('canvas');
      cv.width = bmp.width * k; cv.height = bmp.height * k;
      cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
      blob = await new Promise(r => cv.toBlob(r, /png|webp/.test(file.type) ? 'image/png' : 'image/jpeg', .9));
    }
  }
  return (await api('file', { body: blob })).url;
}
export function download(blob, name) {
  const a = h('a', { href: URL.createObjectURL(blob), download: name.replace(/[\\/:*?"<>|]/g, ' ') });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
/** Retrato con botón para cambiarlo. */
export function portrait(obj, onset, cls = '') {
  const b = h('button.retrato', { type: 'button', class: cls, 'aria-label': 'Imagen', title: 'Imagen' });
  const draw = () => b.replaceChildren(obj.img ? h('img', { src: obj.img, alt: '', referrerpolicy: 'no-referrer' }) : icon('imagen'));
  b.onclick = async e => {
    const pick = async () => { try { const f = await pickFile('image/*'); if (f) { onset(await upload(f, 1200)); draw(); } } catch (x) { oops(x); } };
    obj.img ? menu(b, [{ label: 'Ver', icon: 'ampliar', run: () => showImage(obj.img) }, { label: 'Cambiar', icon: 'imagen', run: pick }, { label: 'Quitar', icon: 'basura', run: () => { onset(null); draw(); } }]) : pick();
  };
  draw();
  return b;
}
export const showImage = src => dialog('Imagen', () => h('img.grande', { src, alt: '', referrerpolicy: 'no-referrer' }), { wide: true });

// ------------------------------------------------------------ HTML ajeno
const TAGS = new Set('P DIV H1 H2 H3 H4 BR HR B STRONG I EM U S STRIKE DEL SUB SUP MARK SPAN FONT A UL OL LI TABLE TBODY THEAD TR TD TH BLOCKQUOTE PRE CODE IMG DETAILS SUMMARY INPUT'.split(' '));
const CSS = ['color', 'background-color', 'text-align', 'font-size', 'font-family', 'font-weight', 'font-style', 'text-decoration', 'text-decoration-line', 'margin-left', 'width', 'float'];
/** Deja solo etiquetas y estilos de texto: nada que ejecute código. */
export function clean(html) {
  const doc = new DOMParser().parseFromString(html || '', 'text/html');
  const walk = n => {
    for (const c of [...n.childNodes]) {
      if (c.nodeType === 8) { c.remove(); continue; }
      if (c.nodeType !== 1) continue;
      if (/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|TEMPLATE|SVG|MATH|TITLE|META|LINK)$/i.test(c.tagName)) { c.remove(); continue; }
      walk(c);
      if (!TAGS.has(c.tagName)) { c.replaceWith(...c.childNodes); continue; }
      const st = CSS.map(p => [p, c.style.getPropertyValue(p)]).filter(x => x[1] && x[1] !== '1.05rem' && !/url|expression/i.test(x[1]));
      for (const a of [...c.attributes]) {
        const v = a.value;
        const ok = a.name === 'href' ? /^(https?:|mailto:|#)/i.test(v) : a.name === 'src' ? /^(https?:|\/archivos\/|data:image\/(png|jpe?g|gif|webp))/i.test(v)
          : a.name === 'class' ? /^(wl|leer|secreto|salto|tareas|hecha)( |$)/.test(v) : a.name === 'type' ? v === 'checkbox' : ['data-ref', 'checked', 'open', 'colspan', 'rowspan', 'alt', 'color', 'contenteditable'].includes(a.name);
        if (!ok) c.removeAttribute(a.name);
      }
      if (st.length) c.style.cssText = st.map(x => x.join(':')).join(';');
      if (c.tagName === 'INPUT' && c.type !== 'checkbox') c.remove();
      if (c.tagName === 'A' && c.href) { c.target = '_blank'; c.rel = 'noopener noreferrer'; }
      if (c.tagName === 'IMG') c.referrerPolicy = 'no-referrer';
    }
  };
  walk(doc.body);
  return doc.body.innerHTML.replaceAll('\u2063', '');
}

// ----------------------------------------------- referencias entre elementos
export const LORE = ['PNJ', 'Lugar', 'Facción', 'Misión', 'Objeto', 'Dios', 'Suceso', 'Secreto', 'Sesión'];
const ROUTE = { chars: 'personajes', lore: 'mundo', docs: 'documentos', sheets: 'hojas', maps: 'mapa', creatures: 'bestiario', monsters: 'bestiario', items: 'arsenal', magic: 'arsenal', gear: 'arsenal', spells: 'conjuros' };
const SRDCOLL = { monsters: 'monsters', magic: 'magic', gear: 'items', spells: 'spells' };
export const deref = ref => {
  const i = (ref || '').indexOf(':'), c = ref?.slice(0, i), id = ref?.slice(i + 1);
  return SRDCOLL[c] ? S.srd[SRDCOLL[c]].find(x => x.id === id) : ROUTE[c] ? get(c, id) : null;
};
export const kindOf = ref => { const c = ref.split(':')[0]; return c === 'lore' ? deref(ref)?.type || 'PNJ' : { chars: 'Personaje', docs: 'Documento', sheets: 'Hoja', maps: 'Mapa', creatures: 'Criatura', monsters: 'Criatura', items: 'Arsenal', magic: 'Arsenal', gear: 'Arsenal', spells: 'Conjuro' }[c]; };
export const hrefOf = ref => { const [c, id] = ref.split(':'); return `#/${ROUTE[c]}/${id}`; };
export const go = ref => { location.hash = ref.includes(':') ? hrefOf(ref) : '#/' + ref; };
let srdIndex;
/** Todo lo que se puede buscar o enlazar. */
export function everything(withSrd = true) {
  const own = ['chars', 'lore', 'docs', 'sheets', 'maps', 'creatures', 'items'].flatMap(c => list(c).map(x => ({ ref: `${c}:${x.id}`, name: x.name || 'Sin nombre' })));
  srdIndex ||= Object.entries(SRDCOLL).flatMap(([c, k]) => S.srd[k].map(x => ({ ref: `${c}:${x.id}`, name: x.name })));
  return withSrd ? own.concat(srdIndex) : own;
}
export function search(q, pool = everything(), max = 30) {
  const n = norm(q).trim();
  if (!n) return pool.slice(0, max);
  const words = n.split(/\s+/);
  return pool.map(x => { const m = norm(x.name); return [!words.every(w => m.includes(w)) ? 0 : m === n ? 4 : m.startsWith(n) ? 3 : m.includes(' ' + n) ? 2 : 1, x]; })
    .filter(x => x[0]).sort((a, b) => b[0] - a[0] || a[1].name.length - b[1].name.length).slice(0, max).map(x => x[1]);
}
/** Buscador emergente: devuelve la referencia elegida o null. */
export function pick(title, pool, { create } = {}) {
  return new Promise(done => {
    let out = null, sel = 0, res = [];
    const d = dialog(title, close => {
      const ul = h('div.resultados', { role: 'listbox' });
      const choose = r => { out = r; close(); };
      const draw = () => {
        res = search(q.value, pool);
        if (create && q.value.trim() && !res.some(r => norm(r.name) === norm(q.value.trim()))) res.push({ name: `Crear «${q.value.trim()}»`, make: q.value.trim() });
        sel = clamp(sel, 0, Math.max(0, res.length - 1));
        ul.replaceChildren(...res.map((r, i) => h('button', { type: 'button', role: 'option', class: i === sel ? 'on' : '', 'aria-selected': String(i === sel), onclick: () => choose(r) }, h('span', r.name), r.ref && h('small', kindOf(r.ref)))));
      };
      const q = h('input', { type: 'search', 'aria-label': 'Buscar', autocomplete: 'off', oninput: () => { sel = 0; draw(); }, onkeydown: e => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = clamp(sel + (e.key === 'ArrowDown' ? 1 : -1), 0, res.length - 1); draw(); $('.on', ul)?.scrollIntoView({ block: 'nearest' }); }
        if (e.key === 'Enter' && res[sel]) { e.preventDefault(); choose(res[sel]); }
      } });
      draw();
      return h('div', q, ul);
    });
    d.addEventListener('close', () => done(out));
  });
}

/** Vínculos con nombre más las menciones [[ ]] de los textos. */
export function edges() {
  const out = list('links').filter(l => deref(l.a) && deref(l.b)).map(l => ({ a: l.a, b: l.b, label: l.label, id: l.id }));
  const seen = new Set(out.flatMap(l => [l.a + '|' + l.b, l.b + '|' + l.a]));
  for (const c of ['lore', 'docs', 'chars']) for (const x of list(c)) {
    const a = `${c}:${x.id}`;
    for (const m of ((x.body || '') + (x.notes || '')).matchAll(/data-ref="([\w:-]+)"/g)) {
      if (m[1] === a || seen.has(a + '|' + m[1]) || !deref(m[1])) continue;
      seen.add(a + '|' + m[1]); seen.add(m[1] + '|' + a);
      out.push({ a, b: m[1] });
    }
  }
  return out;
}
export async function addLink(a) {
  const r = await pick('Vincular con', everything(false).filter(x => x.ref !== a).concat(everything().filter(x => x.ref.startsWith('monsters:'))), { create: true });
  if (!r) return;
  const b = r.make ? 'lore:' + add('lore', { type: 'PNJ', name: r.make }).id : r.ref;
  const l = await ask('Vínculo', [{ k: 'label', label: 'Relación', list: 'relaciones' }], 'Vincular');
  if (l) add('links', { a, b, label: l.label });
}
