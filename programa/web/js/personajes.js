// Fichas de los jugadores: importar de nivel20, consultar y ajustar durante la partida.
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
  api,
  oops,
  dialog,
  field,
  input,
  select,
  portrait,
  menu,
  confirm,
  sign,
  mod,
  clamp,
  norm,
  pickFile,
  toast,
  ask,
  uid,
  clean,
  $,
} from './nucleo.js';
import { check, dicey, throwDice } from './dados.js';
import { AB, abilities } from './criaturas.js';
import { richEditor } from './editor.js';
import { ties } from './vinculos.js';
import { spellCard } from './compendio.js';

const NAMES = ['Fuerza', 'Destreza', 'Constitución', 'Inteligencia', 'Sabiduría', 'Carisma'];
export const SKILLS = [
  ['Acrobacias', 1],
  ['Arcanos', 3],
  ['Atletismo', 0],
  ['Engañar', 5],
  ['Historia', 3],
  ['Interpretación', 5],
  ['Intimidar', 5],
  ['Investigación', 3],
  ['Juego de Manos', 1],
  ['Medicina', 4],
  ['Naturaleza', 3],
  ['Percepción', 4],
  ['Perspicacia', 4],
  ['Persuasión', 5],
  ['Religión', 3],
  ['Sigilo', 1],
  ['Supervivencia', 4],
  ['Trato con Animales', 4],
];
export const skill = (c, n) =>
  c.skills?.find((s) => norm(s[0]) === norm(n))?.[1] ?? mod(c.ab[SKILLS.find((s) => s[0] === n)[1]]);
export const passive = (c) => 10 + skill(c, 'Percepción');
export const party = () => list('chars').filter((c) => !c.away);
/** Lo que cambia jugando vive en c.now y sobrevive a «Actualizar». */
export const now = (c) => (c.now ||= { hp: c.hpMax, temp: 0, conds: [], used: {}, ok: 0, ko: 0 });

const KEEP = ['id', 'now', 'notes', 'player', 'away', 'color', 'xp'];
async function sync(c, fresh) {
  const old = { ...c };
  const wasFull = c.now && c.now.hp >= c.hpMax;
  for (const k of Object.keys(c)) if (!KEEP.includes(k)) delete c[k];
  Object.assign(c, fresh);
  if (old.imgOwn) {
    c.img = old.img;
    c.imgOwn = true;
  }
  c.url ||= old.url;
  c.t = Date.now();
  if (c.now) c.now.hp = wasFull ? c.hpMax : Math.min(c.now.hp, c.hpMax);
  save('chars', c);
}
export async function refresh(c, b) {
  b.disabled = true;
  b.classList.add('gira');
  try {
    await sync(c, await api('nivel20', { body: { url: c.url } }));
    toast(`${c.name}: al día`);
  } catch (e) {
    oops(e);
  }
  b.disabled = false;
  b.classList.remove('gira');
}
export function addCharacter() {
  dialog('Añadir personajes', (close) => {
    const t = h('textarea', {
      rows: 4,
      autofocus: true,
      placeholder: 'https://nivel20.com/games/dnd-5/characters/…',
      'aria-label': 'Enlaces de nivel20, uno por línea',
    });
    const err = h('div.fallos', { role: 'alert' });
    const load = h('button.btn.pri', { type: 'submit' }, 'Importar de nivel20');
    return h(
      'form',
      {
        onsubmit: async (e) => {
          e.preventDefault();
          const urls = [...new Set(t.value.split(/\s+/).filter(Boolean))];
          if (!urls.length) return t.focus();
          load.disabled = true;
          err.replaceChildren();
          const bad = [];
          for (const u of urls) {
            load.textContent = `Importando ${urls.indexOf(u) + 1} de ${urls.length}`;
            try {
              const f = await api('nivel20', { body: { url: u } });
              const old = list('chars').find((c) => c.url === f.url);
              old ? await sync(old, f) : add('chars', { ...f, t: Date.now() });
            } catch (x) {
              bad.push(u);
              err.append(h('p', `${u}: ${x.message}`));
            }
          }
          load.disabled = false;
          load.textContent = 'Importar de nivel20';
          if (!bad.length) close();
          else {
            t.value = bad.join('\n');
            err.append(
              h(
                'p',
                'Si la ficha es privada: ábrela en tu navegador, guárdala con Ctrl+S y elige aquí ese archivo.',
              ),
            );
          }
        },
      },
      t,
      err,
      h(
        'footer',
        btn('Archivo guardado', async () => {
          const f = await pickFile('.html,.htm');
          if (!f) return;
          try {
            add('chars', {
              ...(await api('nivel20/html', { body: await f.arrayBuffer().then((b) => new Blob([b])) })),
              url: urlsOf(t.value),
              t: Date.now(),
            });
            close();
          } catch (x) {
            err.replaceChildren(h('p', x.message));
          }
        }),
        btn('Crear a mano', () => {
          close();
          edit(null);
        }),
        load,
      ),
    );
  });
}
const urlsOf = (v) => v.split(/\s+/).find((u) => u.includes('nivel20.com')) || undefined;

export function edit(src) {
  const c = src || {
    name: '',
    level: 1,
    classes: '',
    race: '',
    ab: [10, 10, 10, 10, 10, 10],
    hpMax: 10,
    ac: 10,
    init: 0,
    prof: 2,
    speed: '9 m',
    saves: [0, 0, 0, 0, 0, 0],
    skills: [],
    attacks: [],
    spells: [],
    features: [],
  };
  const x = structuredClone(c),
    own = !src || src.own;
  const f = (k, label, type = 'text', extra = {}) =>
    field(
      label,
      input({
        type,
        value: x[k],
        oninput: (v) => {
          x[k] = v;
        },
        ...extra,
      }),
    );
  dialog(
    src ? c.name : 'Personaje',
    (close) =>
      h(
        'form.crear-pj',
        {
          onsubmit: (e) => {
            e.preventDefault();
            if (!x.name.trim()) return;
            x.ab = x.ab.map((v) => v ?? 10);
            x.hpMax = Math.max(1, x.hpMax || 1);
            x.level = clamp(x.level || 1, 1, 20);
            x.ac ??= 10;
            x.init ??= 0;
            x.prof ??= 2;
            if (own) {
              // a mano: se calculan; en nivel20 ya vienen hechos
              const plus = (n) => (x.pk?.includes(n) ? x.prof : 0);
              x.own = true;
              x.skills = SKILLS.map(([n, a]) => [n, mod(x.ab[a]) + plus(n)]);
              x.saves = x.ab.map((v, i) => mod(v) + plus(NAMES[i]));
            }
            x.attacks = (x.atk ?? (x.attacks || []).map((a) => a.join(' | ')).join('\n'))
              .split('\n')
              .map((l) => l.split('|').map((s) => s.trim()))
              .filter((l) => l[0])
              .map((l) => [l[0], l[1] || '+0', l[2] || '']);
            delete x.atk;
            if (src && x.now) x.now.hp = Math.min(x.now.hp, x.hpMax);
            if (x.img !== c.img) x.imgOwn = true;
            src ? save('chars', x) : add('chars', x);
            close();
          },
        },
        h(
          'div.con-retrato',
          portrait(
            x,
            (v) => {
              x.img = v;
            },
            'aventurero',
          ),
          h(
            'div.rejilla',
            f('name', 'Nombre', 'text', { required: true }),
            f('player', 'Jugador'),
            f('race', 'Raza'),
            f('classes', 'Clase', 'text', { ph: 'Guerrero 3' }),
          ),
        ),
        h(
          'div.rejilla.seis',
          f('level', 'Nivel', 'number', { min: 1, max: 20 }),
          f('hpMax', 'PG', 'number', { min: 1 }),
          f('ac', 'CA', 'number'),
          f('init', 'Iniciativa', 'number'),
          f('prof', 'Competencia', 'number'),
          f('speed', 'Velocidad'),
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
                value: x.ab[i],
                oninput: (v) => {
                  x.ab[i] = v;
                },
              }),
            ),
          ),
        ),
        own &&
          [
            ['Salvaciones competentes', NAMES],
            ['Habilidades competentes', SKILLS.map((s) => s[0])],
          ].map(([t, ns]) =>
            h(
              'fieldset',
              h('legend', t),
              h(
                'div.marcas',
                ns.map((n) =>
                  h(
                    'label',
                    h('input', {
                      type: 'checkbox',
                      checked: x.pk?.includes(n),
                      onchange: (e) => {
                        x.pk = (x.pk || []).filter((k) => k !== n).concat(e.target.checked ? n : []);
                      },
                    }),
                    n,
                  ),
                ),
              ),
            ),
          ),
        field(
          'Ataques',
          input({
            type: 'textarea',
            rows: 3,
            ph: 'Espada larga | +5 | 1d8+3 cortante',
            value: (x.attacks || []).map((a) => a.join(' | ')).join('\n'),
            oninput: (v) => {
              x.atk = v;
            },
          }),
        ),
        f('langs', 'Idiomas'),
        h('footer', h('button.btn.pri', { type: 'submit' }, 'Guardar')),
      ),
    { wide: true },
  );
}

const TABS = [
  ['Tiradas', 1],
  ['Rasgos', (c) => c.features?.length],
  ['Magia', (c) => c.spells?.length || c.slots?.some(Boolean)],
  ['Equipo', (c) => c.gear?.length || c.loot || c.profs?.length || c.langs],
  ['Historia', (c) => c.lore?.length || c.align],
  ['Notas', 1],
];
let tab = 'Tiradas';
/** Ficha completa. vitals:false cuando la fila del combate ya enseña vida, CA e iniciativa.
 * pide: en el móvil de un jugador, con qué se piden los cambios a la app del máster. */
export function sheet(c, { vitals = true, solo = false, pide } = {}) {
  const box = h('article.perfil.pj'),
    n = now(c);
  const put = () => save('chars', c, { quiet: true });
  const slots = (l) =>
    Array.from({ length: c.slots?.[l - 1] || 0 }, (_, j) =>
      h('input', {
        type: 'checkbox',
        'aria-label': `Espacio de nivel ${l} gastado`,
        checked: j < (n.used[l - 1] || 0),
        onchange: (e) => {
          const v = clamp((n.used[l - 1] || 0) + (e.target.checked ? 1 : -1), 0, c.slots[l - 1]);
          if (pide) return pide({ k: 'espacio', l, v });
          n.used[l - 1] = v;
          put();
          draw();
        },
      }),
    );
  const draw = () => {
    const T = TABS.filter(([t, ok]) => (ok === 1 || ok(c)) && !(pide && t === 'Notas'));
    if (!T.some(([t]) => t === tab)) tab = 'Tiradas';
    const body = {
      Tiradas: () => [
        h(
          'div.dos',
          h(
            'div.defensa',
            c.attacks?.length > 0 &&
              h(
                'section',
                h('h2', 'Ataques'),
                h(
                  'table.tiradas-t',
                  h(
                    'tbody',
                    c.attacks.map(([a, b, d]) =>
                      h(
                        'tr',
                        h('th', { scope: 'row' }, a),
                        h('td', check(parseInt(b.replace('−', '-')) || 0, `${a} · ${c.name}`)),
                        h('td', dicey(d, `${a} · ${c.name}`)),
                      ),
                    ),
                  ),
                ),
              ),
            h(
              'section',
              h('h2', 'Salvaciones'),
              h(
                'table.tiradas-t',
                h(
                  'tbody',
                  NAMES.map((x, i) =>
                    h(
                      'tr',
                      h('th', { scope: 'row' }, x),
                      h('td', check(c.saves?.[i] ?? mod(c.ab[i]), `Salvación de ${x} · ${c.name}`)),
                    ),
                  ),
                ),
              ),
            ),
          ),
          h(
            'section',
            h('h2', 'Habilidades'),
            h(
              'table.tiradas-t',
              h(
                'tbody',
                SKILLS.map(([x]) =>
                  h('tr', h('th', { scope: 'row' }, x), h('td', check(skill(c, x), `${x} · ${c.name}`))),
                ),
              ),
            ),
          ),
        ),
      ],
      Rasgos: () =>
        c.features.map(([t, x]) =>
          h(
            'details.rasgo-d',
            h('summary', t),
            x.split('\n').map((p) => h('p', dicey(p, `${t} · ${c.name}`))),
          ),
        ),
      Magia: () => [
        c.spellDc &&
          h(
            'dl.cifras',
            h('div', h('dt', 'CD'), h('dd', String(c.spellDc))),
            h('div', h('dt', 'Ataque'), h('dd', check(c.spellAtk || 0, `Conjuro · ${c.name}`))),
          ),
        [
          ...new Set([
            ...(c.spells || []).map((s) => s[0]),
            ...(c.slots || []).flatMap((k, i) => (k ? [i + 1] : [])),
          ]),
        ]
          .sort((a, b) => a - b)
          .map((l) =>
            h(
              'section',
              h('div.par', h('h2', l ? 'Nivel ' + l : 'Trucos'), l > 0 && slots(l)),
              h(
                'ul.conjuros',
                (c.spells || [])
                  .filter((s) => s[0] === l)
                  .map(([, nm]) => {
                    const s = S.srd.spells.find((q) => norm(q.name) === norm(nm));
                    return h(
                      'li',
                      s
                        ? h(
                            'button.wl',
                            { type: 'button', onclick: () => dialog(s.name, () => spellCard(s)) },
                            nm,
                          )
                        : nm,
                    );
                  }),
              ),
            ),
          ),
      ],
      Equipo: () => [
        (c.gear?.length > 0 || c.loot) &&
          h(
            'ul',
            [...(c.gear || []), ...(c.loot || '').split('\n').filter(Boolean)].map((g) => h('li', g)),
          ),
        h(
          'dl.prosa',
          c.langs && h('div', h('dt', 'Idiomas'), h('dd', c.langs)),
          c.profs?.length > 0 && h('div', h('dt', 'Competencias'), h('dd', c.profs.join('. '))),
        ),
      ],
      Historia: () =>
        h(
          'dl.prosa.larga',
          [c.align && ['Alineamiento', c.align], ...(c.lore || [])].filter(Boolean).map(([k, v]) =>
            h(
              'div',
              h('dt', k),
              h(
                'dd',
                v.split('\n').map((p) => h('p', p)),
              ),
            ),
          ),
        ),
      Notas: () => [
        ties('chars:' + c.id, draw),
        richEditor(
          c.notes,
          (v) => {
            c.notes = v;
            put();
          },
          { small: true },
        ),
      ],
    }[tab];
    box.replaceChildren(
      ...[
        h(
          'header',
          vitals &&
            (pide
              ? c.img && h('span.retrato', h('img', { src: c.img, alt: '', referrerpolicy: 'no-referrer' }))
              : portrait(
                  c,
                  (v) => {
                    c.img = v;
                    c.imgOwn = !!v;
                    put();
                  },
                  'aventurero',
                )),
          h(
            'div',
            vitals && h('h1', c.name),
            h(
              'p.linea',
              [c.race, c.classes, !c.classes && 'Nivel ' + c.level, c.player].filter(Boolean).join(', '),
            ),
          ),
          !pide &&
            h(
              'div.acciones',
              solo && ib('mas', 'Añadir personajes', addCharacter),
              c.url &&
                (() => {
                  const b = ib('refrescar', 'Actualizar desde nivel20', () => refresh(c, b));
                  return b;
                })(),
              c.url &&
                h(
                  'a.ib',
                  {
                    href: c.url,
                    target: '_blank',
                    rel: 'noopener',
                    title: 'Abrir en nivel20',
                    'aria-label': 'Abrir en nivel20',
                  },
                  icon('enlace'),
                ),
              ib('puntos', 'Más', (e) =>
                menu(e.currentTarget, [
                  { label: 'Descanso corto', icon: 'corazon', run: () => shortRest(c) },
                  { label: 'Descanso largo', icon: 'corazon', run: () => longRest([c]) },
                  null,
                  { label: 'Editar', icon: 'editar', run: () => edit(c) },
                  {
                    label: c.away ? 'Vuelve a la mesa' : 'Hoy no juega',
                    icon: c.away ? 'ojo' : 'ojono',
                    run: () => {
                      c.away = !c.away;
                      save('chars', c);
                    },
                  },
                  {
                    label: 'Borrar',
                    icon: 'basura',
                    bad: true,
                    run: () => {
                      del('chars', c.id);
                      if (location.hash.includes(c.id)) location.hash = '#/personajes';
                    },
                  },
                ]),
              ),
            ),
        ),
        h(
          'div.vitales',
          vitals && hpBox(c, draw, pide),
          vitals &&
            h(
              'dl.cifras',
              [
                ['CA', c.ac],
                ['Iniciativa', check(c.init || 0, `Iniciativa · ${c.name}`)],
                ['Percepción pasiva', passive(c)],
              ].map(([a, b]) => h('div', h('dt', a), h('dd', b.nodeType ? b : String(b)))),
            ),
          h(
            'dl.cifras.finas',
            [['Velocidad', c.speed], ['Competencia', sign(c.prof || 2)], c.senses && ['Sentidos', c.senses]]
              .filter(Boolean)
              .map(([a, b]) => h('div', h('dt', a), h('dd.txt', b))),
          ),
        ),
        abilities(c.ab, c.name),
        h(
          'div.pestanas',
          { role: 'tablist' },
          T.map(([t]) =>
            h(
              'button',
              {
                type: 'button',
                role: 'tab',
                'aria-selected': String(t === tab),
                onclick: () => {
                  tab = t;
                  draw();
                },
              },
              t,
            ),
          ),
        ),
        h('div.hoja', body()),
      ].filter(Boolean),
    );
  };
  draw();
  return box;
}

/** Cambia la vida respetando los temporales. */
export function hurt(o, max, n) {
  if (n < 0) {
    const t = Math.min(o.temp || 0, -n);
    o.temp = (o.temp || 0) - t;
    n += t;
  }
  if (o.hp <= 0 && n > 0) {
    o.ok = 0;
    o.ko = 0;
  }
  o.hp = clamp(o.hp + n, 0, max);
}
/** Daño o cura con su efecto en la concentración. con: bonificador de salvación de Constitución. */
export function hit(o, max, d, name, con) {
  hurt(o, max, d);
  if (!o.conc || d >= 0) return;
  if (o.hp <= 0) {
    o.conc = false;
    return;
  }
  const dc = Math.max(10, Math.floor(-d / 2));
  toast(`${name}: concentración, CD ${dc}`, {
    action: 'Tirar',
    run: () => throwDice('1d20' + (con < 0 ? con : '+' + con), `Concentración CD ${dc} · ${name}`),
  });
}
export const conSave = (c) => c.saves?.[2] ?? mod(c.ab[2]);
export const hpBar = (hp, max, temp) =>
  h('div.vida', {
    role: 'img',
    'aria-label': `${hp} de ${max}`,
    class: hp <= max / 4 ? 'grave' : hp <= max / 2 ? 'mal' : '',
    style: { '--v': clamp(hp / max, 0, 1), '--t': clamp((temp || 0) / max, 0, 1) },
  });
export function hpBox(c, done, pide) {
  const n = now(c);
  const go = (d) => {
    if (pide) return pide({ k: 'vida', d });
    hit(n, c.hpMax, d, c.name, conSave(c));
    save('chars', c);
    done();
  };
  return h(
    'div.pg',
    hpEdit(
      () => n,
      c.hpMax,
      go,
      (v) => {
        if (pide) return pide({ k: 'temp', v });
        n.temp = v;
        save('chars', c);
        done();
      },
    ),
    hpBar(n.hp, c.hpMax, n.temp),
  );
}
/** Vida actual con daño y curación: escribe un número y pulsa. */
export function hpEdit(o, max, go, setTemp) {
  const inp = h('input', {
    type: 'number',
    min: 0,
    'aria-label': 'Cantidad',
    inputmode: 'numeric',
    onclick: (e) => e.stopPropagation(),
    onkeydown: (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        apply(e.shiftKey ? 1 : -1);
      }
    },
  });
  const apply = (s) => {
    const v = inp.value === '' ? 1 : Math.floor(Math.abs(+inp.value));
    if (v) go(s * v);
  };
  const b = (s, ic, t) =>
    ib(
      ic,
      t,
      (e) => {
        e.stopPropagation();
        apply(s);
      },
      { class: s < 0 ? 'dano' : 'cura' },
    );
  return h(
    'div.pg-ctl',
    h(
      'button.pg-num',
      {
        type: 'button',
        title: 'PG temporales',
        'aria-label': `${o().hp} de ${max} PG. Poner temporales`,
        onclick: async (e) => {
          e.stopPropagation();
          const v = await ask('PG temporales', [
            { k: 't', label: 'Cantidad', type: 'number', min: 0, value: o().temp || 0 },
          ]);
          if (v) setTemp(Math.max(0, v.t || 0));
        },
      },
      h('strong', String(o().hp)),
      h('small', `/ ${max}`),
      o().temp > 0 && h('em', '+' + o().temp),
    ),
    b(-1, 'menos', 'Daño'),
    inp,
    b(1, 'mas', 'Curar'),
  );
}
async function shortRest(c) {
  const v = await ask(
    'Descanso corto',
    [{ k: 'n', label: 'PG recuperados', type: 'number', min: 0 }],
    'Descansar',
  );
  if (v) {
    hurt(now(c), c.hpMax, v.n || 0);
    save('chars', c);
  }
}
export function longRest(cs) {
  const before = cs.map((c) => structuredClone(now(c)));
  for (const c of cs) {
    const n = now(c),
      i = n.conds.find((x) => x.startsWith('Cansancio'));
    Object.assign(n, {
      hp: c.hpMax,
      temp: 0,
      used: {},
      ok: 0,
      ko: 0,
      conc: false,
      conds: n.conds.filter((x) => x !== i && x !== 'Inconsciente'),
    });
    const k = i ? (+i.split(' ')[1] || 1) - 1 : 0;
    if (k) n.conds.push('Cansancio ' + k);
    save('chars', c);
  }
  toast('Descanso largo hecho', {
    action: 'Deshacer',
    run: () =>
      cs.forEach((c, i) => {
        c.now = before[i];
        save('chars', c);
      }),
  });
}

export function view(root, id) {
  const cur = get('chars', id) || list('chars')[0];
  const draw = () => {
    const all = list('chars');
    root.replaceChildren(
      all.length
        ? h(
            'div.lienzo.fichas',
            all.length > 1 &&
              h(
                'div.caras-pj',
                all.map((c) =>
                  h(
                    'a',
                    {
                      href: '#/personajes/' + c.id,
                      title: c.name,
                      'aria-label': c.name,
                      'aria-current': c === cur ? 'true' : null,
                      class: c.away ? 'fuera' : '',
                    },
                    c.img
                      ? h('img', { src: c.img, alt: '', referrerpolicy: 'no-referrer' })
                      : icon('persona'),
                    c !== cur && h('span', c.name),
                  ),
                ),
                ib('mas', 'Añadir personajes', addCharacter),
              ),
            sheet(cur, { solo: all.length === 1 }),
          )
        : h('div.vacio', btn('Añadir personajes', addCharacter, { class: 'pri' }, 'mas')),
    );
  };
  draw();
  let live = true;
  const repite = () => live && (get('chars', id) || !id) && view(root, id),
    escribe = () => root.contains(document.activeElement) && document.activeElement.isContentEditable;
  return {
    refresh: (c, i, remote) => {
      if (c !== 'chars') return;
      // un jugador cambia su vida mientras se escriben las notas: se espera a que se suelten
      if (remote && escribe())
        root.addEventListener('focusout', () => setTimeout(repite, 250), { once: true });
      else repite();
    },
    destroy: () => {
      live = false;
    },
  };
}
