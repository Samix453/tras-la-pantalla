// Arranque, menú, rutas y buscador general.
import {
  openWeb,
  S,
  h,
  ib,
  icon,
  $,
  boot,
  openCampaign,
  get,
  list,
  camp,
  onChange,
  pick,
  everything,
  hrefOf,
  oops,
  clamp,
} from './nucleo.js';
import { apply, themeDialog } from './temas.js';
import { openTray, refreshLog } from './dados.js';
import * as mesa from './mesa.js';
import * as mapa from './mapa.js';
import * as personajes from './personajes.js';
import * as mundo from './mundo.js';
import * as grafo from './grafo.js';
import * as hojas from './hojas.js';
import * as criaturas from './criaturas.js';
import * as comp from './compendio.js';
import { portada } from './campanas.js';
import { inicio } from './publicar.js';
import { SIZES, TYPES } from './criaturas.js';

const api = { addToFight: mesa.addToFight };
const V = {
  mesa: ['Mesa', mesa.view],
  mapa: ['Mapa', mapa.view],
  personajes: ['Personajes', personajes.view],
  mundo: ['Mundo', mundo.mundo],
  conexiones: ['Conexiones', grafo.view],
  documentos: ['Documentos', mundo.documentos],
  hojas: ['Hojas', hojas.view],
  bestiario: ['Bestiario', criaturas.view],
  arsenal: ['Arsenal', comp.arsenal],
  conjuros: ['Conjuros', comp.conjuros],
  reglas: ['Reglas', comp.reglas],
  azar: ['Azar', comp.azar],
};
const root = $('#vista'),
  nav = $('#menu');
let view = null,
  route = '';

function drawNav() {
  const c = camp();
  nav.hidden = !c;
  if (!c) return;
  document.title = c.name;
  nav.classList.toggle('compacto', localStorage.menuCompacto === '1');
  nav.replaceChildren(
    h('a.campana', { href: '#/', title: c.name + ' · Cambiar de partida', 'aria-label': c.name },
      icon('sello'), h('span', c.name)),
    ...Object.entries(V).map(([k, [t]]) =>
      h(
        'a',
        {
          href: '#/' + k,
          class: ['mundo', 'documentos', 'bestiario'].includes(k) ? 'corte' : '',
          'aria-current': k === route ? 'page' : null,
          title: t,
          'aria-label': t,
        },
        icon(k),
        h('span', t),
      ),
    ),
    h(
      'div.pie',
      ib('plegar', 'Menú compacto', () => {
        nav.classList.toggle('compacto');
        localStorage.menuCompacto = nav.classList.contains('compacto') ? '1' : '0';
        drawNav();
        $('.plegar', nav)?.focus();
      }, { class: 'plegar', 'aria-pressed': String(nav.classList.contains('compacto')) }),
      ib('buscar', 'Buscar en todo (Ctrl+K)', find),
      ib('dados', 'Dados (D)', () => openTray(), {
        class: 'boton-dados',
        'aria-pressed': String(document.body.classList.contains('con-dados')),
      }),
      ib('temas', 'Aspecto', themeDialog),
    ),
  );
}
function render() {
  const [, r = '', id] = location.hash.split('/');
  view?.destroy?.();
  view = null;
  if (!V[r] || !S.c) {
    if (r && !S.c) {
      location.hash = '#/';
      return;
    }
    route = '';
    nav.hidden = true;
    document.body.classList.remove('con-dados');
    document.title = 'Tras la Pantalla';
    view = portada(root);
    return;
  }
  const same = route === r;
  route = r;
  drawNav();
  if (!same) root.replaceChildren();
  root.dataset.vista = r;
  try {
    view = V[r][1](root, id && decodeURIComponent(id), api);
  } catch (e) {
    oops(e);
  }
  if (localStorage.dados && innerWidth > 1100) openTray(true);
}
async function find() {
  const r = await pick('Buscar', everything());
  if (r) location.hash = hrefOf(r.ref);
}
addEventListener('hashchange', render);
addEventListener('click', (e) => {
  const a = e.target.closest?.('a[href^=http]');
  if (!a || a.origin === location.origin || a.isContentEditable) return;
  e.preventDefault();
  openWeb(a.href);
});
addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && S.c) {
    e.preventDefault();
    if (!$('dialog[open]')) find();
    return;
  }
  if (
    e.key.toLowerCase() === 'd' &&
    S.c &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    !e.target.closest?.('input,textarea,select,[contenteditable=true],dialog,.rejas')
  )
    openTray();
});
onChange((c, i, remote) => {
  if (c === 'settings') apply();
  if (c === 'campaigns' && route) drawNav();
  if (c === 'rolls') refreshLog();
  if (c === 'campaigns' && S.c && !camp()) {
    S.c = null;
    location.hash = '#/';
  }
  try {
    view?.refresh?.(c, i, remote);
  } catch (e) {
    oops(e);
  }
  if (['docs', 'items'].includes(c)) lists();
});
const dl = (id, xs) =>
  h(
    'datalist',
    { id },
    [...new Set(xs)].filter(Boolean).map((value) => h('option', { value })),
  );
function lists() {
  $('#listas').replaceChildren(
    dl('relaciones', [
      'aliado de',
      'enemigo de',
      'familia de',
      'amigo de',
      'ama a',
      'odia a',
      'traicionó a',
      'le debe',
      'trabaja para',
      'gobierna',
      'miembro de',
      'vive en',
      'está en',
      'posee',
      'busca',
      'protege',
      'teme a',
      'conoce el secreto de',
      'mentor de',
      'rival de',
    ]),
    dl('tipos', TYPES),
    dl('danos', [
      'cortante',
      'perforante',
      'contundente',
      'fuego',
      'frío',
      'relámpago',
      'trueno',
      'ácido',
      'veneno',
      'necrótico',
      'radiante',
      'psíquico',
      'de fuerza',
    ]),
    dl('categorias', [
      ...S.srd.items.map((x) => x.cat),
      ...list('items').map((x) => x.cat),
      'Objeto maravilloso',
      'Poción',
      'Anillo',
    ]),
    dl('rarezas', ['común', 'infrecuente', 'raro', 'muy raro', 'legendario', 'artefacto']),
    dl('carpetas', S.c ? list('docs').map((d) => d.folder) : []),
  );
}
try {
  await boot();
  apply();
  lists();
  const last = localStorage.campana;
  if (last && get('campaigns', last) && location.hash.length > 2) await openCampaign(last);
  render();
  inicio().catch(console.error);
} catch (e) {
  root.replaceChildren(
    h('div.vacio', h('p', 'No se pudo abrir. Cierra la ventana del programa y vuelve a abrir Iniciar.bat.')),
  );
  console.error(e);
}
