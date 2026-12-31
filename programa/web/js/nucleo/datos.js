// Hablar con el servidor y guardar: list, get, save, add, del.
import { $, $$, uid } from './basico.js';
import { toast } from './ventanas.js';

const ME = uid();
export async function api(path, { method = 'POST', body, type, raw } = {}) {
  const bin = body instanceof Blob || body instanceof ArrayBuffer || typeof body === 'string';
  let r;
  try {
    r = await fetch('/api/' + path, {
      method,
      headers: {
        'X-Cliente': ME,
        ...(body != null && {
          'Content-Type': type || (bin ? body.type || 'application/octet-stream' : 'application/json'),
        }),
      },
      body: body == null ? undefined : bin ? body : JSON.stringify(body),
    });
  } catch {
    throw new Error('El programa no responde. ¿Sigue abierta su ventana?');
  }
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'No ha funcionado');
  return raw ? r.blob() : r.json();
}
/** Abre una web de fuera en el navegador de siempre, no en la ventana de la app. */
export const openWeb = (url) => api('abrir', { body: { url } }).catch((e) => toast(e.message, { bad: true }));

// --------------------------------------------------------------------- datos
export const LIB = new Set(['campaigns', 'creatures', 'items', 'tables', 'settings']);
export const S = {
  c: null,
  lib: {},
  data: {},
  srd: { monsters: [], spells: [], magic: [], items: [], conditions: [] },
};
const box = (coll) => (LIB.has(coll) ? S.lib : S.data);
const listeners = new Set();
export const onChange = (f) => {
  listeners.add(f);
  return () => listeners.delete(f);
};
const emit = (coll, id, remote) => listeners.forEach((f) => f(coll, id, remote));

export const list = (coll) => (box(coll)[coll] ||= []);
export const get = (coll, id) => list(coll).find((x) => x.id === id);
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
    if (failing) {
      failing.remove();
      failing = null;
    }
  } catch (e) {
    if (pending.get(key) !== p) return;
    failing ||= toast('No se está guardando. Abre otra vez el programa y sigue: no se pierde nada.', {
      stay: true,
      bad: true,
    });
    p.t = setTimeout(() => flush(key), 2000);
  }
}
const avisar = () => dispatchEvent(new Event('datos')); // algo ha cambiado, aquí o en otra ventana
const queue = (coll, id, obj, wait) => {
  const key = `${LIB.has(coll) ? '_' : S.c}/${coll}/${id}`;
  clearTimeout(pending.get(key)?.t);
  pending.set(key, { obj, t: setTimeout(() => flush(key), wait) });
  avisar();
};
addEventListener('beforeunload', (e) => {
  if (pending.size) {
    pending.forEach((_, k) => flush(k));
    e.preventDefault();
  }
});
export const flushAll = () => Promise.all([...pending.keys()].map(flush));

/** Guarda en memoria al momento y en disco enseguida. */
export function save(coll, obj, { quiet = false, wait = 250, remote = false } = {}) {
  const l = list(coll),
    i = l.findIndex((x) => x.id === obj.id);
  i < 0 ? l.push(obj) : (l[i] = obj);
  queue(coll, obj.id, obj, wait);
  if (!quiet) emit(coll, obj.id, remote);
  return obj;
}
export function add(coll, obj) {
  return save(coll, { id: uid(), ...obj }, { wait: 0 });
}
export function del(coll, id, { undo = true } = {}) {
  const l = list(coll),
    i = l.findIndex((x) => x.id === id);
  if (i < 0) return;
  const [x] = l.splice(i, 1);
  // los vínculos del elemento se van con él y vuelven con él
  const ties = ['campaigns', 'settings', 'links'].includes(coll)
    ? []
    : list('links').filter((k) => [k.a, k.b].includes(coll + ':' + id));
  ties.forEach((k) => del('links', k.id, { undo: false }));
  queue(coll, id, null, 0);
  emit(coll, id, false);
  if (undo)
    toast(`${x.name || 'Elemento'}: borrado`, {
      action: 'Deshacer',
      run: () => {
        save(coll, x);
        ties.forEach((k) => save('links', k));
      },
    });
}

/** Vuelca lo nuevo sobre lo viejo sin cambiar los objetos: quien ya tenga uno en la mano ve lo último. */
export function into(old, fresh) {
  if (Array.isArray(old) && Array.isArray(fresh)) {
    const by = new Map(old.filter((x) => x?.id).map((x) => [x.id, x]));
    old.splice(0, old.length, ...fresh.map((x) => (x?.id && by.has(x.id) ? into(by.get(x.id), x) : x)));
    return old;
  }
  if (
    !old ||
    !fresh ||
    typeof old !== 'object' ||
    typeof fresh !== 'object' ||
    Array.isArray(old) !== Array.isArray(fresh)
  )
    return fresh;
  for (const k of Object.keys(old)) if (!(k in fresh)) delete old[k];
  for (const k of Object.keys(fresh)) old[k] = into(old[k], fresh[k]);
  return old;
}
// Tras un corte (programa cerrado, portátil dormido) puede haber cambios que no llegaron
async function catchUp() {
  await flushAll();
  if (pending.size) return void setTimeout(catchUp, 2500);
  const c = S.c,
    [lib, data] = await Promise.all([
      api('all/_', { method: 'GET' }),
      c ? api('all/' + c, { method: 'GET' }) : {},
    ]);
  if (pending.size || S.c !== c || JSON.stringify([lib, data]) === JSON.stringify([S.lib, S.data])) return;
  S.lib = lib;
  S.data = data;
  dispatchEvent(new Event('hashchange'));
  avisar();
}
function listen() {
  const es = new EventSource('/api/events');
  let opened = false;
  es.onopen = () => {
    if (opened) catchUp().catch(console.error);
    opened = true;
  };
  es.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.by === ME || (m.c !== '_' && m.c !== S.c)) return;
    if (m.coll === 'jugadores') return dispatchEvent(new Event('jugadores')); // piden algo: pedidos.js
    if (pending.has(`${m.c}/${m.coll}/${m.id}`)) return; // lo de aquí es posterior y está a punto de guardarse
    const l = list(m.coll),
      i = l.findIndex((x) => x.id === m.id);
    if (m.obj) i < 0 ? l.push(m.obj) : into(l[i], m.obj);
    else if (i >= 0) l.splice(i, 1);
    emit(m.coll, m.id, true);
    avisar();
  };
}
export async function boot() {
  const [lib, srd] = await Promise.all([
    api('all/_', { method: 'GET' }),
    fetch('/data/srd.json').then((r) => r.json()),
  ]);
  S.lib = lib;
  S.srd = srd;
  listen();
}
export async function openCampaign(id) {
  await flushAll();
  $$('#avisos .aviso').forEach((t) => $('button', t) && t.remove()); // sus «Deshacer» son de la otra partida
  S.data = await api('all/' + id, { method: 'GET' });
  S.c = id;
  avisar();
}
