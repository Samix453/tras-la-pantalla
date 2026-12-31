// La app de bolsillo: abrir, escribir y listo. Se guarda en cada letra y sale hacia el PC en cuanto hay conexión.
import { h, ib, btn, select, uid, toast } from '../js/nucleo.js';
import { DEF, apply } from '../js/temas.js';
import {
  cargar,
  unir,
  partidas,
  aspecto,
  ideas,
  idea,
  anotar,
  borrar,
  mover,
  deDoc,
  pendiente,
} from './ideas.js';
import { APP, conectado, entrar, volver, pasar } from './nube.js';

cargar();
apply({ ...DEF, ...aspecto() });
let abierta = null, // la idea que se está escribiendo
  pasando = false,
  repetir = false,
  fallo = '',
  timer;
const cual = () => partidas()[0]?.id || '';

const hoja = h('textarea', {
    'aria-label': 'Idea',
    placeholder: 'Una idea…',
    autofocus: true,
    oninput: () => {
      anotar(cual(), (abierta ||= uid()), hoja.value);
      pintar();
      luego(2000);
    },
  }),
  arriba = h('header'),
  lista = h('ul');
document.body.append(arriba, hoja, lista);

function abrir(id) {
  abierta = id;
  const d = id && deDoc(idea(cual(), id));
  hoja.value = d ? d.texto : '';
  hoja.readOnly = !!d && !d.llano;
  pintar();
  if (!hoja.readOnly) hoja.focus();
}
function pintar() {
  const ps = partidas(),
    c = cual();
  arriba.replaceChildren(
    ...[
      ps.length > 1 &&
        select(
          ps.map((p) => [p.id, p.name]),
          c,
          (a) => {
            if (abierta && idea(c, abierta)) mover(c, abierta, a);
            localStorage.partida = a;
            pintar();
            luego(0);
          },
          { 'aria-label': 'Partida' },
        ),
      estado(ps),
      abierta &&
        ib('basura', 'Borrar', () => {
          const deshacer = borrar(c, abierta);
          abrir(null);
          luego(0);
          toast('Idea borrada', {
            action: 'Deshacer',
            run: () => {
              deshacer();
              pintar();
              luego(0);
            },
          });
        }),
      abierta && ib('mas', 'Idea nueva', () => abrir(null)),
    ].filter(Boolean),
  );
  lista.replaceChildren(
    ...ideas(c)
      .filter((x) => x.id !== abierta)
      .map((x) => h('li', h('button', { type: 'button', onclick: () => abrir(x.id) }, x.name))),
  );
}
function estado(ps) {
  if (!conectado()) return btn('Conectar Dropbox', entrar, { disabled: !APP });
  const t =
    fallo ||
    (hoja.readOnly && 'Tiene formato: se edita en el PC') ||
    (!ps.length ? 'Falta sincronizar en el PC' : pendiente() ? 'Sin enviar' : 'Enviado');
  return h('small', { role: 'status', class: fallo ? 'malo' : '' }, t);
}

const luego = (ms) => {
  clearTimeout(timer);
  timer = setTimeout(sincronizar, ms);
};
async function sincronizar() {
  if (pasando) return void (repetir = true);
  if (!conectado() || !navigator.onLine) return;
  pasando = true;
  const antes = abierta && idea(cual(), abierta);
  try {
    await pasar();
    fallo = '';
  } catch (e) {
    console.error(e);
    fallo = e instanceof TypeError ? '' : e.message; // TypeError: sin cobertura, ya se ve «Sin enviar»
  }
  pasando = false;
  apply({ ...DEF, ...aspecto() });
  if (antes && abierta) {
    const ahora = idea(cual(), abierta);
    if (!ahora)
      abrir(null); // borrada en el PC
    else if (deDoc(ahora).texto.trim() !== hoja.value.trim()) abrir(abierta);
  }
  pintar();
  if (repetir) {
    repetir = false;
    luego(500);
  }
}
addEventListener('online', () => luego(0));
document.addEventListener('visibilitychange', () => luego(0)); // al salir, lo último; al volver, lo nuevo

pintar();
try {
  await volver();
} catch (e) {
  fallo = e.message;
  toast(e.message, { bad: true });
}
pintar();
luego(0);
navigator.storage?.persist?.();
if (navigator.serviceWorker) {
  navigator.serviceWorker.register('sw.js');
  await Promise.all([navigator.serviceWorker.ready, document.fonts.ready]);
  const suyos = performance
    .getEntriesByType('resource')
    .map((x) => x.name)
    .filter((u) => u.startsWith(location.origin));
  (await navigator.serviceWorker.ready).active.postMessage([
    ...new Set([location.origin + location.pathname, ...suyos]),
  ]);
}
