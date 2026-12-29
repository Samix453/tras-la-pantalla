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
import { TEMAS, themeDialog } from './temas.js';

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
    const cs = [...list('campaigns')].sort((a, b) => (b.created || 0) - (a.created || 0));
    root.replaceChildren(
      h(
        'div.portada',
        h('header', h('h1', 'Tras la Pantalla'), ib('temas', 'Aspecto', themeDialog)),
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
                    : h('span.letra', { 'aria-hidden': 'true' }, c.name[0]),
                  h('span', h('b', c.name), h('small', c.kind)),
                ),
                ib('puntos', `Más sobre ${c.name}`, (e) => more(e, c)),
              ),
            ),
          ),
        h(
          'div.par',
          btn('Partida nueva', create, { class: cs.length ? '' : 'pri' }, 'mas'),
          btn('Aventura lista para jugar', () => make(valdehueso()), {}, 'mundo'),
          btn('Importar', imp, {}, 'subirA'),
        ),
      ),
    );
  };
  draw();
  return { refresh: (c) => c === 'campaigns' && draw() };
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
