// Las ideas, guardadas en el móvil con el mismo formato que usa el PC (programa/sincro.py): [c, coll, id, j, t].
// Cada idea es un documento de la carpeta «Ideas». De cada fila queda la versión más reciente.
import { esc } from '../js/nucleo.js';

const IDEAS = 'Ideas';
const clave = (f) => f.slice(0, 3).join('/');
let filas = new Map();
const leer = (f) => f?.[3] && JSON.parse(f[3]);

export function cargar() {
  filas = new Map(JSON.parse(localStorage.filas || '[]').map((f) => [clave(f), f]));
}
const guardar = () => {
  localStorage.filas = JSON.stringify([...filas.values()]);
};
const interesa = ([c, coll, id, j]) =>
  c === '_' ? coll === 'campaigns' || id === 'ui' : coll === 'docs' && j && JSON.parse(j).folder === IDEAS;

/** Lo que llega de los otros equipos. Del resto de la partida no se guarda nada aquí. */
export function unir(nuevas) {
  for (const f of nuevas) {
    const hay = filas.get(clave(f));
    if (hay ? f[4] > hay[4] : interesa(f)) filas.set(clave(f), f);
  }
  const [c] = partidas();
  if (c) localStorage.partida = c.id; // una partida nueva en el PC no cambia la de aquí
  if (c) for (const f of [...filas.values()]) if (!f[0]) mover('', f[2], c.id); // escritas antes de conocer las partidas
  guardar();
}
function escribir(c, id, doc) {
  const f = [c, 'docs', id, doc && JSON.stringify({ ...doc, id })],
    antes = filas.get(clave(f))?.[4] || 0;
  filas.set(clave(f), [...f, Math.max(Date.now() / 1000, antes + 0.001)]); // también con el reloj del PC adelantado
}
export function mover(c, id, a) {
  if (c === a) return;
  escribir(a, id, leer(filas.get(`${c}/docs/${id}`)));
  if (c) escribir(c, id, null);
  else filas.delete(`/docs/${id}`); // nunca salió de aquí
  guardar();
}
/** La primera es la que se está usando. */
export const partidas = () =>
  [...filas.values()]
    .filter((f) => f[1] === 'campaigns')
    .map(leer)
    .filter(Boolean)
    .sort(
      (a, b) =>
        (b.id === localStorage.partida) - (a.id === localStorage.partida) ||
        (b.created || 0) - (a.created || 0),
    );
export const aspecto = () => leer(filas.get('_/settings/ui'));
export const ideas = (c) =>
  [...filas.values()]
    .filter((f) => f[0] === c && f[1] === 'docs' && leer(f)?.folder === IDEAS)
    .sort((a, b) => b[4] - a[4])
    .map(leer);

const partir = (body) => new DOMParser().parseFromString(body || '', 'text/html').body;
const html = (t) =>
  t
    .split('\n')
    .map((l) => `<p>${esc(l) || '<br>'}</p>`)
    .join('');
/** La primera línea es el título; si es larga, se recorta y el texto va entero en el documento. */
export function aDoc(texto) {
  const [uno, ...resto] = texto.trim().split('\n');
  if (uno.length > 80)
    return { name: uno.slice(0, 60).replace(/\s+\S*$/, '') + '…', body: html(texto.trim()) };
  return { name: uno, body: resto.length ? html(resto.join('\n')) : '' };
}
/** llano: si en el PC se le ha dado formato, aquí solo se lee, para no estropearlo. */
export function deDoc({ name, body }) {
  const b = partir(body),
    dentro = [...b.childNodes].map((n) => n.textContent).join('\n'),
    corte = name?.endsWith('…') && dentro.startsWith(name.slice(0, -1));
  return {
    texto: corte
      ? dentro
      : [name, b.childNodes.length && dentro].filter((x) => typeof x === 'string').join('\n'),
    llano: !b.childNodes.length || partir(html(dentro)).innerHTML === b.innerHTML,
  };
}
export const idea = (c, id) => leer(filas.get(`${c}/docs/${id}`));
export function anotar(c, id, texto) {
  escribir(c, id, texto.trim() ? { ...idea(c, id), ...aDoc(texto), folder: IDEAS } : null);
  guardar();
}
export function borrar(c, id) {
  const era = idea(c, id);
  escribir(c, id, null);
  guardar();
  return () => {
    escribir(c, id, era);
    guardar();
  };
}
/** Lo que se manda, y una marca que cambia si cambia. */
export function envio() {
  const mias = [...filas.values()].filter((f) => f[0] && f[1] === 'docs');
  return { filas: mias, marca: mias.map((f) => f[2] + f[4]).join() };
}
export const pendiente = () =>
  envio().marca !== (localStorage.enviado || '') || [...filas.values()].some((f) => !f[0]);
