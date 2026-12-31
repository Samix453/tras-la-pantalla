// Portada: elegir, crear, copiar, exportar e importar campañas.
import {
  S,
  h,
  ib,
  btn,
  icon,
  list,
  get,
  save,
  del,
  api,
  menu,
  ask,
  confirm,
  pickFile,
  upload,
  oops,
  toast,
  download,
  openCampaign,
  flushAll,
  uid,
} from './nucleo.js';
import { valdehueso } from './aventura.js';
import { themeDialog } from './temas.js';
import { sincroDialog } from './sincro.js';
import { copiasDialog } from './copias.js';

const KINDS = ['Campaña', 'One-shot', 'Historia'];
export async function enter(id) {
  try {
    await openCampaign(id);
    localStorage.campana = id;
    location.hash = '#/mesa';
  } catch (e) {
    oops(e);
  }
}
export function portada(root) {
  const create = async () => {
    const v = await ask(
      'Partida',
      [
        { k: 'name', label: 'Nombre', required: true },
        { k: 'kind', label: 'Clase', type: 'select', options: KINDS },
      ],
      'Crear',
    );
    if (v) make({ campaign: v, data: START(v.kind) });
  };
  const make = async (p) => {
    try {
      const c = await api('campaign', { body: p });
      if (!get('campaigns', c.id)) list('campaigns').push(c);
      await enter(c.id);
    } catch (e) {
      oops(e);
    }
  };
  const imp = async () => {
    try {
      const f = await pickFile('.zip');
      if (!f) return;
      const c = await api('import', { body: f });
      S.lib = await api('all/_', { method: 'GET' });
      enter(c.id);
    } catch (e) {
      oops(e);
    }
  };
  const more = (e, c) =>
    menu(e.currentTarget, [
      {
        label: 'Editar',
        icon: 'editar',
        run: async () => {
          const v = await ask(c.name, [
            { k: 'name', label: 'Nombre', value: c.name, required: true },
            { k: 'kind', label: 'Clase', type: 'select', options: KINDS, value: c.kind },
          ]);
          if (v) save('campaigns', { ...c, ...v });
        },
      },
      {
        label: 'Portada',
        icon: 'imagen',
        run: async () => {
          try {
            const f = await pickFile('image/*');
            if (f) save('campaigns', { ...c, img: await upload(f, 1200) });
          } catch (x) {
            oops(x);
          }
        },
      },
      {
        label: 'Duplicar',
        icon: 'copiar',
        run: async () => {
          try {
            await flushAll();
            const n = await api('dup/' + c.id);
            if (!get('campaigns', n.id)) list('campaigns').push(n);
            draw();
          } catch (x) {
            oops(x);
          }
        },
      },
      {
        label: 'Exportar',
        icon: 'bajarA',
        run: async () => {
          try {
            await flushAll();
            download(await api('export/' + c.id, { method: 'GET', raw: true }), c.name + '.campaña.zip');
          } catch (x) {
            oops(x);
          }
        },
      },
      null,
      {
        label: 'Borrar',
        icon: 'basura',
        bad: true,
        run: async () => {
          if (await confirm(`¿Borrar «${c.name}» y todo lo que contiene?`, 'Borrar para siempre')) {
            del('campaigns', c.id, { undo: false });
            if (localStorage.campana === c.id) delete localStorage.campana;
            draw();
          }
        },
      },
    ]);
  const draw = () => {
    const last = localStorage.campana;
    const cs = [...list('campaigns')].sort((a, b) =>
      Number(b.id === last) - Number(a.id === last) || (b.created || 0) - (a.created || 0),
    );
    root.replaceChildren(
      h(
        'div.portada',
        h('header', icon('sello'), h('h1', h('span', 'Tras la '), 'Pantalla')),
        cs.length > 0 &&
          h(
            'div.partidas',
            cs.map((c) =>
              h(
                'article',
                h(
                  'button',
                  { type: 'button', onclick: () => enter(c.id) },
                  c.img
                    ? h('img', { src: c.img, alt: '' })
                    : null,
                  h('span', h('b', c.name), h('small', c.kind)),
                ),
                ib('puntos', `Más sobre ${c.name}`, (e) => more(e, c)),
              ),
            ),
          ),
        h(
          'div.par',
          btn('Partida nueva', create, { class: cs.length ? '' : 'pri' }),
          btn('Aventura lista para jugar', () => make(valdehueso())),
          btn('Importar', imp),
          btn('Sincronizar', sincroDialog),
          btn('Copias', copiasDialog),
          btn('Aspecto', themeDialog),
        ),
      ),
    );
  };
  draw();
  const keys = (e) => {
    if (!['ArrowUp', 'ArrowDown'].includes(e.key) || document.querySelector('dialog[open], .menu')) return;
    const items = [...root.querySelectorAll('.partidas article > button:first-child, .par .btn')];
    if (!items.length) return;
    e.preventDefault();
    const i = items.indexOf(document.activeElement);
    const step = e.key === 'ArrowDown' ? 1 : -1;
    items[(i < 0 ? (step > 0 ? 0 : items.length - 1) : (i + step + items.length) % items.length)].focus();
  };
  addEventListener('keydown', keys);
  return {
    refresh: (c) => c === 'campaigns' && draw(),
    destroy: () => removeEventListener('keydown', keys),
  };
}
const START = (kind) => {
  const s = (n, b) => ({ id: uid(), name: n, body: b });
  return kind === 'One-shot'
    ? {
        docs: [
          s(
            'Guion',
            '<h2>Gancho</h2><p><br></p><h2>Escena 1</h2><p><br></p><h2>Escena 2</h2><p><br></p><h2>Final</h2><p><br></p>',
          ),
        ],
      }
    : kind === 'Campaña'
      ? {
          docs: [
            s(
              'Sesión cero',
              '<h2>Tono</h2><p><br></p><h2>Límites</h2><p><br></p><h2>Por qué van juntos</h2><p><br></p>',
            ),
          ],
        }
      : {};
};
