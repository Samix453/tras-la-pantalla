// Arsenal, conjuros, reglas y tablas al azar: consulta rápida.
import {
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
  dialog,
  go,
  uid,
  ask,
  $,
} from './nucleo.js';
import { dicey, throwDice } from './dados.js';
import { split } from './lista.js';
import { REGLAS } from './reglas.js';
import { TABLAS, rollTable } from './azar.js';

const PO = { pc: 0.01, pp: 0.1, pe: 0.5, po: 1, ppt: 10 };
export const inGold = (p) => {
  const m = String(p || '')
    .replace(/[ .](?=\d{3})/g, '')
    .replace(',', '.')
    .match(/([\d.]+)\s*(ppt|pc|pp|pe|po)/);
  return m ? m[1] * PO[m[2]] : null;
};
const FAM = {
  Armas: /^Armas/,
  Armaduras: /^(Armaduras|Escudos)/,
  Equipo: /^(Equipo|Munición|Herramientas)/,
  'Posada y viajes': /^(Monturas|Vehículos|Posada|Servicios)/,
  Mágicos: null,
};
const catOf = (x) => x.cat || x.kind || 'Otros';
const famOf = (x) =>
  x.rarity ? 'Mágicos' : Object.keys(FAM).find((k) => FAM[k]?.test(catOf(x))) || 'Equipo';
const ROWS = [
  ['price', 'Precio'],
  ['dmg', 'Daño'],
  ['props', 'Propiedades'],
  ['ac', 'CA'],
  ['str', 'Fuerza'],
  ['stealth', 'Sigilo'],
  ['weight', 'Peso'],
  ['extra', 'Datos'],
  ['rarity', 'Rareza'],
];

const fa = { q: '', fam: 'Armas', mine: false, sort: '' };
export function arsenal(root, id) {
  const cur = id && (get('items', id) || S.srd.items.concat(S.srd.magic).find((x) => x.id === id));
  if (cur && !fa.q && famOf(cur) !== fa.fam && !fa.mine) fa.fam = famOf(cur);
  const draw = () => {
    const pool = list('items')
      .concat(fa.mine ? [] : S.srd.items, fa.mine ? [] : S.srd.magic)
      .filter((x) => norm(x.name).includes(norm(fa.q)) && (fa.q || fa.mine || famOf(x) === fa.fam));
    const cats = [...new Set(S.srd.items.map((x) => x.cat))];
    pool.sort(
      fa.sort
        ? (a, b) => (inGold(a.price) ?? 1e9) - (inGold(b.price) ?? 1e9) || byName(a, b)
        : (a, b) =>
            catOf(a) === catOf(b)
              ? byName(a, b)
              : ((cats.indexOf(catOf(a)) + 99) % 99) - ((cats.indexOf(catOf(b)) + 99) % 99) ||
                catOf(a).localeCompare(catOf(b), 'es'),
    );
    split(root, {
      coll: 'arsenal',
      filt: fa,
      cur,
      rows: pool,
      href: (x) => '#/arsenal/' + x.id,
      redraw: draw,
      group: fa.sort || fa.q ? null : catOf,
      row: (x) => [
        h('span', x.name),
        get('items', x.id) && !fa.mine && icon('estrella'),
        h('small', x.price || x.rarity || ''),
      ],
      tools: [
        h(
          'button.btn',
          {
            type: 'button',
            'aria-pressed': String(fa.mine),
            onclick: () => {
              fa.mine = !fa.mine;
              draw();
            },
          },
          'Míos',
        ),
        !fa.mine &&
          select(
            Object.keys(FAM),
            fa.fam,
            (v) => {
              fa.fam = v;
              fa.q = '';
              const q = $('input[type=search]', root);
              if (q) q.value = '';
              draw();
            },
            { 'aria-label': 'Categoría' },
          ),
        h(
          'button.btn',
          {
            type: 'button',
            'aria-pressed': String(!!fa.sort),
            onclick: () => {
              fa.sort = fa.sort ? '' : 'price';
              draw();
            },
          },
          'Por precio',
        ),
      ],
      add: ['Crear objeto', () => editItem(null)],
      detail: cur && [
        h(
          'div.acciones',
          get('items', cur.id) && ib('editar', 'Editar', () => editItem(cur)),
          ib('copiar', 'Copiar y editar', () => {
            const { id: _, ...x } = structuredClone(cur);
            editItem({ ...x, name: x.name + ' (copia)' });
          }),
          get('items', cur.id) &&
            ib('basura', 'Borrar', () => {
              del('items', cur.id);
              location.hash = '#/arsenal';
            }),
        ),
        h(
          'article.perfil',
          h('header', cur.img && h('img.retrato', { src: cur.img, alt: '' }), h('h1', cur.name)),
          cur.detail && h('p.linea', cur.detail),
          h(
            'dl.cifras',
            ROWS.filter(([k]) => cur[k] && !(k === 'rarity' && cur.detail)).map(([k, t]) =>
              h('div', h('dt', t), h('dd.txt', k === 'dmg' ? dicey(cur[k], cur.name) : cur[k])),
            ),
          ),
          (cur.text || '')
            .split('\n')
            .filter(Boolean)
            .map((p) => h('p', dicey(p, cur.name))),
        ),
      ],
    });
  };
  draw();
  return { refresh: (c) => c === 'items' && arsenal(root, id) };
}
function editItem(src) {
  const x = src ? structuredClone(src) : { name: '', cat: 'Armas cuerpo a cuerpo marciales', price: '' };
  const isNew = !x.id || !get('items', x.id);
  if (isNew) x.id = uid();
  x.cat = catOf(x);
  delete x.detail;
  delete x.kind;
  const f = (k, label, extra) =>
    field(
      label,
      input({
        value: x[k],
        oninput: (v) => {
          x[k] = v;
        },
        ...extra,
      }),
    );
  dialog(
    isNew ? 'Objeto' : x.name,
    (close) =>
      h(
        'form',
        {
          onsubmit: (e) => {
            e.preventDefault();
            x.name = x.name.trim();
            if (!x.name) return;
            save('items', x);
            close();
            location.hash = '#/arsenal/' + x.id;
          },
        },
        h(
          'div.con-retrato',
          portrait(x, (v) => {
            x.img = v;
          }),
          h(
            'div.rejilla',
            f('name', 'Nombre', { required: true }),
            f('cat', 'Categoría', { list: 'categorias' }),
            f('price', 'Precio', { ph: '15 po' }),
            f('dmg', 'Daño', { ph: '1d8 cortante' }),
            f('ac', 'CA'),
            f('props', 'Propiedades'),
            f('weight', 'Peso'),
            f('rarity', 'Rareza', { list: 'rarezas' }),
          ),
        ),
        f('text', 'Texto', { type: 'textarea', rows: 6 }),
        h('footer', h('button.btn.pri', { type: 'submit' }, 'Guardar')),
      ),
    { wide: true },
  );
}

const fc = { q: '', level: '', cls: '' };
export const spellCard = (s) =>
  h(
    'article.perfil',
    h('header', h('h1', s.name)),
    h('p.linea', s.level ? `${s.school}, nivel ${s.level}` : `${s.school}, truco`, s.ritual && ', ritual'),
    h(
      'dl.cifras',
      [
        ['Tiempo', s.time],
        ['Alcance', s.range],
        ['Duración', s.dur],
        ['Componentes', s.comp],
      ].map(([a, b]) => h('div', h('dt', a), h('dd.txt', b))),
    ),
    s.text.split('\n').map((p) => h('p', dicey(p, s.name))),
    s.classes && h('p.linea', s.classes.join(', ')),
  );
export function conjuros(root, id) {
  const cur = id && S.srd.spells.find((s) => s.id === id);
  const draw = () =>
    split(root, {
      coll: 'conjuros',
      filt: fc,
      cur,
      redraw: draw,
      href: (s) => '#/conjuros/' + s.id,
      rows: S.srd.spells
        .filter(
          (s) =>
            norm(s.name).includes(norm(fc.q)) &&
            (fc.level === '' || s.level === +fc.level) &&
            (!fc.cls || s.classes?.includes(fc.cls)),
        )
        .sort((a, b) => a.level - b.level || byName(a, b)),
      group: fc.level === '' ? (s) => (s.level ? 'Nivel ' + s.level : 'Trucos') : null,
      row: (s) => [h('span', s.name)],
      tools: [
        select(
          [['', 'Nivel'], [0, 'Trucos'], 1, 2, 3, 4, 5, 6, 7, 8, 9],
          fc.level,
          (v) => {
            fc.level = v;
            draw();
          },
          { 'aria-label': 'Nivel' },
        ),
        select(
          [['', 'Clase'], ...new Set(S.srd.spells.flatMap((s) => s.classes || []).sort())],
          fc.cls,
          (v) => {
            fc.cls = v;
            draw();
          },
          { 'aria-label': 'Clase' },
        ),
      ],
      detail: cur && spellCard(cur),
    });
  draw();
}

let ruleTab = 'Lo básico',
  ruleQ = '';
export function reglas(root) {
  const cond = ['Estados', () => S.srd.conditions.map((c) => [c.name, c.text.split('\n')])];
  const body = h('div.tarjetas');
  const tabs = h('div.pestanas', { role: 'tablist' });
  const draw = () => {
    const all = [...REGLAS, [cond[0], cond[1]()]];
    tabs.replaceChildren(
      ...all.map(([t]) =>
        h(
          'button',
          {
            type: 'button',
            role: 'tab',
            'aria-selected': String(!ruleQ && t === ruleTab),
            onclick: () => {
              ruleTab = t;
              ruleQ = q.value = '';
              draw();
            },
          },
          t,
        ),
      ),
    );
    const n = norm(ruleQ);
    const cards = n
      ? all.flatMap(([, c]) => c).filter((c) => norm(JSON.stringify(c)).includes(n))
      : all.find(([t]) => t === ruleTab)[1];
    body.replaceChildren(
      ...cards.map(([t, rows]) =>
        h(
          'section',
          h('h2', t),
          Array.isArray(rows[0])
            ? h(
                'table',
                h(
                  'tbody',
                  rows.map(([a, b]) =>
                    h('tr', h('th', { scope: 'row' }, String(a)), h('td', dicey(String(b), t))),
                  ),
                ),
              )
            : h(
                'ul',
                rows.map((r) => h('li', dicey(r, t))),
              ),
        ),
      ),
    );
  };
  const q = h('input', {
    type: 'search',
    placeholder: 'Buscar',
    'aria-label': 'Buscar regla',
    value: ruleQ,
    oninput: () => {
      ruleQ = q.value;
      draw();
    },
  });
  root.replaceChildren(h('div.lienzo', h('div.cabecera', tabs, q), body));
  draw();
}

export function azar(root) {
  const body = h('div.tarjetas');
  const draw = () =>
    body.replaceChildren(
      ...TABLAS.concat(list('tables')).map((t) => {
        const own = get('tables', t.id);
        const out = h('p.sale', { 'aria-live': 'polite' }, t.last || '');
        const go = () => {
          try {
            out.textContent = t.last = rollTable(t);
          } catch (e) {
            out.textContent = e.message;
          }
        };
        return h(
          'section',
          h('button.titulo', { type: 'button', onclick: go }, h('h2', t.name), icon('azar')),
          out,
          h(
            'div.par',
            ib('documentos', 'Apuntar en el mundo', () => {
              if (!t.last) go();
              go2(t);
            }),
            own && ib('editar', 'Editar', () => editTable(t, draw)),
            own &&
              ib('basura', 'Borrar', () => {
                del('tables', t.id);
                draw();
              }),
          ),
        );
      }),
      h(
        'section.nueva',
        btn('Crear tabla', () => editTable(null, draw), {}, 'mas'),
      ),
    );
  const go2 = (t) => {
    const x = add('lore', {
      type: t.lore || 'Suceso',
      name: t.last.split(/[.,:]/)[0].slice(0, 60),
      body: `<p>${t.last.replace(/[&<>]/g, '')}</p>`,
    });
    go('lore:' + x.id);
  };
  root.replaceChildren(h('div.lienzo', body));
  draw();
  return { refresh: (c) => c === 'tables' && draw() };
}
async function editTable(t, done) {
  const v = await ask(t ? t.name : 'Tabla', [
    { k: 'name', label: 'Nombre', value: t?.name, required: true },
    {
      k: 'rows',
      label: 'Un resultado por línea',
      type: 'textarea',
      rows: 10,
      value: t?.rows.join('\n'),
      required: true,
    },
  ]);
  if (!v) return;
  const rows = v.rows
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);
  if (!rows.length) return;
  t ? save('tables', { ...t, name: v.name, rows, last: '' }) : add('tables', { name: v.name, rows });
  done();
}
