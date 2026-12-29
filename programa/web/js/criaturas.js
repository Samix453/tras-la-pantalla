// Bestiario: consulta, creación y edición. statblock() se usa también en la mesa y el mapa.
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
  mod,
  sign,
  byName,
  dialog,
  field,
  input,
  select,
  portrait,
  menu,
  go,
  num,
  uid,
  deref,
  toast,
  ask,
  clean,
} from './nucleo.js';
import { dicey, check, average } from './dados.js';
import { XP, CRS, crNum } from './reglas.js';
import { split } from './lista.js';

export const AB = ['FUE', 'DES', 'CON', 'INT', 'SAB', 'CAR'];
export const TYPES = [
  'Aberración',
  'Autómata',
  'Bestia',
  'Celestial',
  'Cieno',
  'Dragón',
  'Elemental',
  'Enjambre',
  'Feérico',
  'Gigante',
  'Humanoide',
  'Infernal',
  'Monstruosidad',
  'Muerto viviente',
  'Planta',
];
export const SIZES = ['Diminuto', 'Pequeño', 'Mediano', 'Grande', 'Enorme', 'Gargantuesco'];
const PROSE = [
  ['saves', 'Salvaciones'],
  ['skills', 'Habilidades'],
  ['vuln', 'Vulnerable'],
  ['resist', 'Resiste'],
  ['immune', 'Inmune'],
  ['condImmune', 'Inmune a estados'],
  ['senses', 'Sentidos'],
  ['langs', 'Idiomas'],
];
const LISTS = [
  ['traits', 'Rasgos'],
  ['actions', 'Acciones'],
  ['bonus', 'Acciones adicionales'],
  ['reactions', 'Reacciones'],
  ['legendary', 'Acciones legendarias'],
];
export const allCreatures = () => list('creatures').concat(S.srd.monsters);
export const creature = (id) => get('creatures', id) || S.srd.monsters.find((m) => m.id === id);
export const refOf = (c) => (S.srd.monsters.includes(c) ? 'monsters:' : 'creatures:') + c.id;

export const abilities = (ab, label) =>
  h(
    'div.caract',
    AB.map((a, i) =>
      h(
        'div',
        h('span', a),
        check(mod(ab[i]), `${a}${label ? ' · ' + label : ''}`),
        h('small', String(ab[i])),
      ),
    ),
  );
const bonuses = (t, who) => {
  const out = [];
  let last = 0;
  for (const m of t.matchAll(/([A-ZÁÉÍÓÚ][\wáéíóúñ ]*?) ([+−-]\d+)/g)) {
    out.push(t.slice(last, m.index), m[1] + ' ', check(+m[2].replace('−', '-'), `${m[1]} · ${who}`));
    last = m.index + m[0].length;
  }
  out.push(t.slice(last));
  return out;
};

/** vitals:false quita lo que la fila del combate ya enseña. */
export function statblock(c, { vitals = true } = {}) {
  return h(
    'article.perfil',
    vitals && h('header', c.img && h('img.retrato', { src: c.img, alt: '' }), h('div', h('h1', c.name))),
    h('p.linea', [c.type, c.size].filter(Boolean).join(' · '), c.align && ', ' + c.align),
    h(
      'dl.cifras',
      vitals && [
        h('div', h('dt', 'CA'), h('dd', String(c.ac), c.acNote && h('small', c.acNote))),
        h('div', h('dt', 'PG'), h('dd', String(c.hp), c.hd && h('small', dicey(c.hd, c.name)))),
      ],
      h('div', h('dt', 'Velocidad'), h('dd.txt', c.speed || '9 m')),
      h(
        'div',
        h('dt', 'Desafío'),
        h('dd', String(c.cr ?? 0), h('small', num(c.xp ?? XP[c.cr] ?? 0) + ' PX')),
      ),
    ),
    abilities(c.ab, c.name),
    h(
      'dl.prosa',
      PROSE.filter(([k]) => c[k]).map(([k, t]) =>
        h('div', h('dt', t), h('dd', k === 'saves' || k === 'skills' ? bonuses(c[k], c.name) : c[k])),
      ),
    ),
    LISTS.filter(([k]) => c[k]?.length).map(([k, t]) =>
      h(
        'section',
        k !== 'traits' && h('h2', t),
        c[k].map(([n, x]) => h('p.rasgo', n && h('b', n), ' ', dicey(x, `${n} · ${c.name}`))),
      ),
    ),
    c.notes && h('section', h('h2', 'Notas'), h('p.rasgo', c.notes)),
  );
}

const blank = () => ({
  name: '',
  type: 'Humanoide',
  size: 'Mediano',
  align: '',
  ac: 12,
  hp: 10,
  hd: '',
  speed: '9 m',
  ab: [10, 10, 10, 10, 10, 10],
  cr: '1/4',
  actions: [],
});

export function editCreature(src, onDone) {
  const c = structuredClone(src || blank());
  const own = src && get('creatures', src.id);
  if (!own) {
    c.id = uid();
    delete c.group;
  }
  const set = (k) => (v) => {
    c[k] = v;
  };
  const f = (k, label, type = 'text', extra = {}) =>
    field(label, input({ type, value: c[k], oninput: set(k), ...extra }));
  dialog(
    own ? c.name : 'Criatura',
    (close) =>
      h(
        'form.ficha-editor',
        {
          onsubmit: (e) => {
            e.preventDefault();
            c.name = c.name.trim();
            if (!c.name) return;
            c.xp = XP[c.cr] ?? 0;
            c.ac ??= 10;
            c.hp = Math.max(1, c.hp ?? 1);
            c.ab = c.ab.map((v) => v ?? 10);
            for (const [k] of LISTS) if (c[k]) c[k] = c[k].filter((r) => r[0].trim() || r[1].trim());
            save('creatures', c);
            close();
            onDone?.(c);
          },
        },
        h(
          'div.con-retrato',
          portrait(c, (v) => {
            c.img = v;
          }),
          h(
            'div.rejilla',
            f('name', 'Nombre', 'text', { required: true }),
            f('type', 'Tipo', 'text', { list: 'tipos' }),
            field('Tamaño', select(SIZES, c.size, set('size'))),
            f('align', 'Alineamiento'),
          ),
        ),
        h(
          'div.rejilla.cinco',
          f('ac', 'CA', 'number', { min: 1 }),
          h(
            'div',
            f('hd', 'Dados de golpe', 'text', {
              ph: '2d8+2',
              oninput: (v, el) => {
                c.hd = v;
                if (/^\d+d\d+\s*([+-]\s*\d+)?$/.test(v.trim())) {
                  c.hp = Math.max(1, average(v));
                  el.form.querySelector('[data-hp]').value = c.hp;
                }
              },
            }),
          ),
          field(
            'PG',
            h('input', {
              type: 'number',
              min: 1,
              value: c.hp,
              'data-hp': '',
              oninput: (e) => {
                c.hp = +e.target.value;
              },
            }),
          ),
          f('speed', 'Velocidad'),
          field('Desafío', select(CRS, c.cr, set('cr'))),
        ),
        h(
          'div.rejilla.seis',
          AB.map((a, i) =>
            field(
              a,
              input({
                type: 'number',
                min: 1,
                max: 30,
                value: c.ab[i],
                oninput: (v) => {
                  c.ab[i] = v;
                },
              }),
            ),
          ),
        ),
        h(
          'div.rejilla',
          PROSE.map(([k, t]) => f(k, t)),
        ),
        LISTS.map(([k, t]) => rows(c, k, t)),
        field('Notas', input({ type: 'textarea', value: c.notes, oninput: set('notes') })),
        h('footer', h('button.btn.pri', { type: 'submit' }, 'Guardar')),
      ),
    { wide: true },
  );
}
function rows(c, k, title) {
  const box = h('fieldset', h('legend', title));
  const draw = () => {
    box.replaceChildren(
      box.firstChild,
      ...(c[k] || []).map((r, i) =>
        h(
          'div.fila-rasgo',
          h('input', {
            type: 'text',
            value: r[0],
            'aria-label': 'Nombre',
            oninput: (e) => {
              r[0] = e.target.value;
            },
          }),
          h('textarea', {
            rows: 2,
            'aria-label': 'Texto',
            value: r[1],
            oninput: (e) => {
              r[1] = e.target.value;
            },
          }),
          ib('basura', 'Quitar', () => {
            c[k].splice(i, 1);
            draw();
          }),
        ),
      ),
      h(
        'div.par',
        k === 'actions' &&
          btn(
            'Ataque',
            async () => {
              const a = await ask(
                'Ataque',
                [
                  { k: 'n', label: 'Nombre', required: true },
                  { k: 'b', label: 'Bonificador', type: 'number', value: 4 },
                  { k: 'd', label: 'Daño', value: '1d6+2' },
                  { k: 't', label: 'Tipo', value: 'cortante', list: 'danos' },
                  { k: 'r', label: 'Alcance', value: '1,5 m' },
                ],
                'Añadir',
              );
              if (!a) return;
              const far = /\//.test(a.r);
              (c[k] ||= []).push([
                a.n,
                `Ataque con arma ${far ? 'a distancia' : 'cuerpo a cuerpo'}: ${sign(a.b || 0).replace('−', '-')} a impactar, alcance ${a.r}, un objetivo. Impacto: ${average(a.d) || 1} (${a.d}) de daño ${a.t}.`,
              ]);
              draw();
            },
            {},
            'arsenal',
          ),
        ib('mas', `Añadir a ${title.toLowerCase()}`, () => {
          (c[k] ||= []).push(['', '']);
          draw();
        }),
      ),
    );
  };
  draw();
  return box;
}

const filt = { q: '', type: '', cr: '', mine: false };
export function view(root, id, { addToFight }) {
  const draw = () => {
    const pool = (filt.mine ? list('creatures') : allCreatures()).filter(
      (c) =>
        (!filt.type || c.type?.startsWith(filt.type)) &&
        (filt.cr === '' || String(c.cr) === filt.cr) &&
        norm(c.name).includes(norm(filt.q)),
    );
    const cur = id && creature(id);
    split(root, {
      coll: 'bestiario',
      filt,
      cur,
      rows: pool.sort(filt.cr === '' ? byName : (a, b) => crNum(a.cr) - crNum(b.cr) || byName(a, b)),
      href: (c) => '#/bestiario/' + c.id,
      row: (c) => [
        h('span', c.name),
        get('creatures', c.id) && !filt.mine && icon('estrella'),
        h('small', String(c.cr ?? 0)),
      ],
      tools: [
        h(
          'button.btn',
          {
            type: 'button',
            'aria-pressed': String(filt.mine),
            onclick: () => {
              filt.mine = !filt.mine;
              draw();
            },
          },
          'Míos',
        ),
        select(
          [['', 'Tipo'], ...TYPES],
          filt.type,
          (v) => {
            filt.type = v;
            draw();
          },
          { 'aria-label': 'Tipo' },
        ),
        select(
          [['', 'VD'], ...CRS],
          filt.cr,
          (v) => {
            filt.cr = v;
            draw();
          },
          { 'aria-label': 'Valor de desafío' },
        ),
      ],
      add: ['Crear criatura', () => editCreature(null, (c) => go('creatures:' + c.id))],
      redraw: draw,
      detail: cur && [
        h(
          'div.acciones',
          S.c && btn('Al combate', () => addToFight(cur), {}, 'arsenal'),
          get('creatures', cur.id) && ib('editar', 'Editar', () => editCreature(cur, draw)),
          ib('copiar', 'Copiar y editar', () => {
            const x = structuredClone(cur);
            delete x.id;
            x.name += ' (copia)';
            editCreature(x, (c) => go('creatures:' + c.id));
          }),
          get('creatures', cur.id) &&
            ib('basura', 'Borrar', () => {
              del('creatures', cur.id);
              location.hash = '#/bestiario';
            }),
        ),
        statblock(cur),
      ],
    });
  };
  draw();
  return { refresh: (coll) => coll === 'creatures' && draw() };
}
