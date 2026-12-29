// Lore de la campaña y documentos: lista, ficha corta, texto y vínculos.
import {
  openWeb,
  S,
  h,
  ib,
  btn,
  icon,
  list,
  get,
  save,
  add,
  del,
  norm,
  byName,
  field,
  input,
  select,
  portrait,
  menu,
  go,
  LORE,
  download,
  api,
  oops,
  ask,
  pickFile,
  toast,
  uid,
  clean,
  dialog,
  $,
  pick,
  debounce,
  esc,
} from './nucleo.js';
import { split } from './lista.js';
import { richEditor, toMarkdown } from './editor.js';
import { ties } from './vinculos.js';
import { allCreatures, creature, statblock } from './criaturas.js';

const F = {
  PNJ: [
    ['Raza'],
    ['Oficio'],
    ['Actitud', ['', 'Amistoso', 'Indiferente', 'Hostil']],
    ['Quiere'],
    ['Esconde'],
    ['Voz'],
  ],
  Lugar: [['Tipo'], ['Región'], ['Gobierna']],
  Facción: [['Líder'], ['Meta'], ['Símbolo']],
  Misión: [['Estado', ['Sin descubrir', 'Activa', 'Cumplida', 'Fallida']], ['Encarga'], ['Recompensa']],
  Objeto: [['Rareza'], ['Dueño'], ['Valor']],
  Dios: [['Dominio'], ['Símbolo']],
  Suceso: [['Fecha']],
  Secreto: [['Lo saben']],
  Sesión: [['Fecha', 'date']],
};
export const LICON = {
  PNJ: 'persona',
  Lugar: 'mapa',
  Facción: 'enemigo',
  Misión: 'ok',
  Objeto: 'arsenal',
  Dios: 'estrella',
  Suceso: 'refrescar',
  Secreto: 'ojono',
  Sesión: 'mesa',
};
const fl = { q: '', type: '' };

export function mundo(root, id, { addToFight }) {
  const cur = get('lore', id);
  const create = (at) =>
    menu(
      at,
      LORE.map((t) => ({ label: t, icon: LICON[t], run: () => make(t) })),
    );
  const make = (t) => {
    const n = list('lore').filter((x) => x.type === t).length + 1;
    const x = add('lore', {
      type: t,
      name: t === 'Sesión' ? `Sesión ${n}` : '',
      ...(t === 'Sesión' && { f: { Fecha: new Date().toLocaleDateString('sv') } }),
    });
    fl.q = '';
    go('lore:' + x.id);
  };
  let detail;
  const build = () => {
    const set = debounce(() => {
      save('lore', cur, { quiet: true });
      draw(true);
    }, 150);
    cur.f ||= {};
    const c = creature(cur.stat);
    detail = h(
      'article.entrada',
      h(
        'header',
        portrait(cur, (v) => {
          cur.img = v;
          save('lore', cur, { quiet: true });
        }),
        h(
          'div',
          h('input.nombre', {
            type: 'text',
            value: cur.name,
            'aria-label': 'Nombre',
            placeholder: 'Nombre',
            autocomplete: 'off',
            oninput: (e) => {
              cur.name = e.target.value;
              set();
            },
          }),
        ),
        h(
          'div.acciones',
          select(
            LORE,
            cur.type,
            (v) => {
              cur.type = v;
              save('lore', cur, { quiet: true });
              build();
              draw();
            },
            { 'aria-label': 'Clase' },
          ),
          ib('basura', 'Borrar', () => {
            del('lore', cur.id);
            location.hash = '#/mundo';
          }),
        ),
      ),
      h(
        'div.datos',
        (F[cur.type] || []).map(([k, o]) =>
          field(
            k,
            Array.isArray(o)
              ? select(o, cur.f[k] ?? o[0], (v) => {
                  cur.f[k] = v;
                  set();
                })
              : input({
                  type: o || 'text',
                  value: cur.f[k],
                  oninput: (v) => {
                    cur.f[k] = v;
                    set();
                  },
                }),
          ),
        ),
      ),
      cur.type === 'PNJ' &&
        h(
          'div.lazos',
          c
            ? [
                h(
                  'span.lazo',
                  h(
                    'button',
                    { type: 'button', onclick: () => dialog(c.name, () => statblock(c, { vitals: true })) },
                    icon('arsenal'),
                    c.name,
                  ),
                  ib('x', 'Quitar perfil', () => {
                    delete cur.stat;
                    save('lore', cur, { quiet: true });
                    build();
                    draw();
                  }),
                ),
                btn(
                  'Al combate',
                  () => addToFight({ ...c, img: cur.img || c.img }, cur.name || c.name),
                  {},
                  'arsenal',
                ),
              ]
            : btn(
                'Perfil de combate',
                async () => {
                  const r = await pick(
                    'Perfil de combate',
                    allCreatures().map((m) => ({ ref: 'creatures:' + m.id, name: m.name, id: m.id })),
                  );
                  if (r) {
                    cur.stat = r.id;
                    save('lore', cur, { quiet: true });
                    build();
                    draw();
                  }
                },
                {},
                'arsenal',
              ),
        ),
      ties('lore:' + cur.id, () => {
        build();
        draw();
      }),
      richEditor(cur.body, (v) => {
        cur.body = v;
        save('lore', cur, { quiet: true });
      }),
    );
  };
  const draw = (listOnly) => {
    const rows = list('lore')
      .filter(
        (x) =>
          (!fl.type || x.type === fl.type) &&
          norm(x.name + JSON.stringify(x.f || {}) + (x.body || '').replace(/<[^>]+>/g, ' ')).includes(
            norm(fl.q),
          ),
      )
      .sort(
        (a, b) =>
          LORE.indexOf(a.type) - LORE.indexOf(b.type) ||
          (a.type === 'Sesión'
            ? (b.f?.Fecha || '').localeCompare(a.f?.Fecha || '') || byName(b, a)
            : byName(a, b)),
      );
    const used = LORE.filter((t) => list('lore').some((x) => x.type === t));
    split(root, {
      coll: 'mundo',
      filt: fl,
      cur,
      rows,
      redraw: () => draw(true),
      href: (x) => '#/mundo/' + x.id,
      group: fl.type ? null : (x) => x.type,
      row: (x) => [
        h(
          'span',
          { class: x.f?.Estado === 'Cumplida' || x.f?.Estado === 'Fallida' ? 'hecho' : '' },
          x.name || 'Sin nombre',
        ),
        h('small', x.type === 'Misión' ? x.f?.Estado || 'Sin descubrir' : x.f?.Oficio || x.f?.Fecha || ''),
      ],
      tools:
        used.length > 1
          ? [
              select(
                [['', 'Todo'], ...used],
                fl.type,
                (v) => {
                  fl.type = v;
                  draw(true);
                },
                { 'aria-label': 'Clase' },
              ),
            ]
          : [],
      add: ['Crear', (e) => create(e.currentTarget)],
      detail: listOnly === true ? null : cur && detail,
      empty: h(
        'div.inicio',
        LORE.map((t) => btn(t, () => make(t), {}, LICON[t])),
      ),
    });
  };
  if (cur) build();
  draw();
  if (cur && !cur.name) $('.nombre', root)?.focus();
  return {
    refresh: (c, i, remote) => {
      if (c === 'lore' && i === id && (remote || !get('lore', id) !== !cur)) mundo(root, id, { addToFight });
      else if (c === 'lore') draw(true);
    },
  };
}

const fd = { q: '' };
export function documentos(root, id) {
  const cur = get('docs', id);
  const open = (x) => go('docs:' + x.id);
  const imp = {
    word: async () => {
      try {
        const f = await pickFile('.docx');
        if (f)
          open(
            add('docs', {
              name: f.name.replace(/\.docx$/i, ''),
              body: clean((await api('docx-in', { body: f })).body),
            }),
          );
      } catch (e) {
        oops(e);
      }
    },
    google: () => fromGoogle(),
  };
  let ed, detail;
  if (cur) {
    const out = (e) =>
      menu(
        e.currentTarget,
        [
          cur.src && {
            label: 'Traer cambios de Google',
            icon: 'refrescar',
            run: () => regoogle('docs', cur, () => documentos(root, id)),
          },
          cur.src && {
            label: 'Abrir en Google',
            icon: 'enlace',
            run: () => openWeb(cur.src),
          },
          cur.src && null,
          {
            label: 'Descargar Word',
            icon: 'bajarA',
            run: async () => {
              try {
                download(
                  await api('docx-out', { body: { html: ed.content() }, raw: true }),
                  cur.name + '.docx',
                );
              } catch (x) {
                oops(x);
              }
            },
          },
          {
            label: 'Descargar Markdown',
            icon: 'bajarA',
            run: () =>
              download(new Blob([toMarkdown(ed.content())], { type: 'text/markdown' }), cur.name + '.md'),
          },
          {
            label: 'Imprimir o PDF',
            icon: 'documentos',
            run: () => {
              document.body.classList.add('imprimiendo');
              print();
              document.body.classList.remove('imprimiendo');
            },
          },
          null,
          {
            label: 'Duplicar',
            icon: 'copiar',
            run: () => {
              const { id: _, ...x } = cur;
              open(add('docs', { ...x, name: cur.name + ' (copia)' }));
            },
          },
          {
            label: 'Borrar',
            icon: 'basura',
            bad: true,
            run: () => {
              del('docs', cur.id);
              location.hash = '#/documentos';
            },
          },
        ].filter((x) => x !== undefined && x !== ''),
      );
    ed = richEditor(
      cur.body,
      (v) => {
        cur.body = v;
        save('docs', cur, { quiet: true });
      },
      { tools: [ib('puntos', 'Más', out)] },
    );
    const nm = debounce(() => {
      save('docs', cur, { quiet: true });
      draw(true);
    }, 150);
    detail = h(
      'article.entrada.doc',
      h(
        'header',
        h('input.nombre', {
          type: 'text',
          value: cur.name,
          'aria-label': 'Nombre',
          placeholder: 'Nombre',
          autocomplete: 'off',
          oninput: (e) => {
            cur.name = e.target.value;
            nm();
          },
        }),
        h('input.carpeta', {
          type: 'text',
          value: cur.folder || '',
          'aria-label': 'Carpeta',
          placeholder: 'Carpeta',
          list: 'carpetas',
          oninput: (e) => {
            cur.folder = e.target.value.trim();
            nm();
          },
        }),
      ),
      ed,
    );
  }
  const create = (e) =>
    menu(e.currentTarget, [
      { label: 'En blanco', icon: 'documentos', run: () => open(add('docs', { name: '', body: '' })) },
      {
        label: 'Guion de sesión',
        icon: 'mesa',
        run: () => open(add('docs', { name: `Guion ${list('docs').length + 1}`, body: GUION })),
      },
      null,
      { label: 'Desde Word', icon: 'subirA', run: imp.word },
      { label: 'Desde Google', icon: 'enlace', run: imp.google },
    ]);
  const draw = (listOnly) =>
    split(root, {
      coll: 'documentos',
      filt: fd,
      cur,
      redraw: () => draw(true),
      href: (x) => '#/documentos/' + x.id,
      rows: list('docs')
        .filter((x) =>
          norm(x.name + (x.folder || '') + (x.body || '').replace(/<[^>]+>/g, ' ')).includes(norm(fd.q)),
        )
        .sort((a, b) => (a.folder || '').localeCompare(b.folder || '', 'es') || byName(a, b)),
      group: (x) => x.folder || null,
      row: (x) => [h('span', x.name || 'Sin nombre')],
      tools: [],
      add: ['Crear documento', create],
      detail: listOnly === true ? null : detail,
      empty: h(
        'div.inicio',
        btn('En blanco', () => open(add('docs', { name: '', body: '' })), {}, 'documentos'),
        btn('Guion de sesión', () => open(add('docs', { name: 'Guion 1', body: GUION })), {}, 'mesa'),
        btn('Desde Word', imp.word, {}, 'subirA'),
        btn('Desde Google', imp.google, {}, 'enlace'),
      ),
    });
  draw();
  if (cur && !cur.name) $('.nombre', root)?.focus();
  return {
    refresh: (c, i, remote) => {
      if (c === 'docs') i === id && remote ? documentos(root, id) : draw(true);
    },
  };
}
const GUION =
  '<h2>Comienzo fuerte</h2><p><br></p><h2>Escenas posibles</h2><ul><li><br></li></ul><h2>Secretos y pistas</h2><ul class="tareas"><li><input type="checkbox">&nbsp;</li></ul><h2>Quién aparece</h2><ul><li><br></li></ul><h2>Peligros</h2><ul><li><br></li></ul><h2>Recompensas</h2><ul><li><br></li></ul>';

export async function fromGoogle() {
  const v = await ask(
    'Traer de Google',
    [{ k: 'url', label: 'Enlace de Docs o Sheets', ph: 'https://docs.google.com/…', required: true }],
    'Traer',
  );
  if (!v) return;
  const t = toast('Trayendo…', { stay: true });
  try {
    const r = await api('google', { body: { url: v.url } });
    const x =
      r.kind === 'doc'
        ? add('docs', { name: r.name, body: clean(r.body), src: r.src })
        : add('sheets', { name: r.name, tabs: r.tabs, src: r.src });
    go((r.kind === 'doc' ? 'docs:' : 'sheets:') + x.id);
  } catch (e) {
    oops(e);
  }
  t.remove();
}
export async function regoogle(coll, x, redraw) {
  const here = location.hash,
    done = () => location.hash === here && redraw();
  try {
    const old = structuredClone(x),
      r = await api('google', { body: { url: x.src } });
    if (r.kind === 'doc') x.body = clean(r.body);
    else x.tabs = r.tabs;
    save(coll, x, { quiet: true });
    done();
    toast('Al día con Google', {
      action: 'Deshacer',
      run: () => {
        Object.assign(x, old);
        save(coll, x, { quiet: true });
        done();
      },
    });
  } catch (e) {
    oops(e);
  }
}
