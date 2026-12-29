// La mesa: grupo y combate en una sola lista; a la derecha, lo que toque leer.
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
  menu,
  ask,
  dialog,
  field,
  input,
  select,
  sign,
  mod,
  uid,
  clamp,
  toast,
  pick,
  everything,
  deref,
  num,
  portrait,
  norm,
  flushAll,
  onChange,
} from './nucleo.js';
import { roll, throwDice, check } from './dados.js';
import { statblock, creature, allCreatures } from './criaturas.js';
import { difficulty, XP } from './reglas.js';
import {
  sheet,
  party,
  now,
  passive,
  hit,
  conSave,
  hpBar,
  hpEdit,
  addCharacter,
  longRest,
} from './personajes.js';
import { richEditor } from './editor.js';

export const state = () => get('state', 'mesa') || { id: 'mesa' };
const setState = (p) => save('state', { ...state(), ...p });
export const fight = () => get('enc', state().enc);
/** Personajes presentes y enemigos, en orden de iniciativa si el combate ha empezado. */
export function entries(e) {
  const pcs = party().map((c) => ({
    id: c.id,
    pc: c,
    name: c.name,
    img: c.img,
    ac: c.ac,
    max: c.hpMax,
    vit: now(c),
    init: e?.ini?.[c.id] ?? null,
    bonus: c.init || 0,
  }));
  if (!e) return pcs;
  const cs = e.cs.map((m) => ({
    id: m.id,
    m,
    name: m.name,
    img: m.img || creature(m.ref)?.img,
    ac: m.ac,
    max: m.max,
    vit: m,
    init: m.init ?? null,
    bonus: m.bonus || 0,
  }));
  const all = pcs.concat(cs);
  return e.round
    ? all.sort((a, b) => (b.init ?? -99) - (a.init ?? -99) || b.bonus - a.bonus || !!b.pc - !!a.pc)
    : all;
}
export const saveEntry = (e, x) => (x.pc ? save('chars', x.pc) : save('enc', e));

export function newFight(name) {
  const e = add('enc', { name: name || `Combate ${list('enc').length + 1}`, cs: [], round: 0 });
  setState({ enc: e.id });
  return e;
}
/** Mete n copias de una criatura en el combate abierto (o en uno nuevo). */
export function join(c, { n = 1, name, roll: r, hidden, enc } = {}) {
  const e = enc || fight() || newFight();
  const base = name || c.name,
    same = e.cs.filter((m) => m.name === base || m.name.startsWith(base + ' '));
  let k = Math.max(0, ...same.map((m) => +m.name.slice(base.length) || 1));
  if (n + same.length > 1 && same.length === 1 && same[0].name === base) same[0].name = base + ' 1';
  const made = [];
  for (let i = 0; i < n; i++) {
    let hp = c.hp || 1;
    if (r && c.hd)
      try {
        hp = Math.max(1, roll(c.hd).total);
      } catch {
        /* dados de golpe escritos a mano: vale la media */
      }
    const m = {
      id: uid(),
      ref: c.id,
      name: n + same.length > 1 ? `${base} ${++k}` : base,
      hp,
      max: hp,
      temp: 0,
      ac: c.ac || 10,
      xp: c.xp || 0,
      bonus: c.ab ? mod(c.ab[1]) : c.bonus || 0,
      conds: [],
      hidden: !!hidden,
      img: name ? c.img : undefined,
    };
    if (e.round) m.init = roll('1d20').total + m.bonus;
    e.cs.push(m);
    made.push(m);
  }
  save('enc', e);
  return made;
}
export async function addToFight(c, name) {
  const v = await ask(
    name || c.name,
    [
      { k: 'n', label: 'Cuántos', type: 'number', min: 1, max: 40, value: 1 },
      { k: 'roll', label: 'Tirar sus PG', type: 'checkbox' },
      { k: 'hidden', label: 'Ocultos', type: 'checkbox' },
    ],
    'Al combate',
  );
  if (!v) return null;
  const made = join(c, { n: clamp(v.n || 1, 1, 40), name, roll: v.roll, hidden: v.hidden });
  toast(`${name || c.name}: en ${fight().name}`, {
    action: 'Ir a la mesa',
    run: () => {
      location.hash = '#/mesa';
    },
  });
  return made;
}
async function pickEnemy() {
  const pool = allCreatures()
    .map((c) => ({ ref: 'creatures:' + c.id, name: c.name, c }))
    .concat(
      list('lore')
        .filter((l) => l.type === 'PNJ' && creature(l.stat))
        .map((l) => ({
          ref: 'lore:' + l.id,
          name: l.name,
          c: { ...creature(l.stat), img: l.img },
          own: l.name,
        })),
    );
  const r = await pick('Enemigo', pool);
  if (r) await addToFight(r.c, r.own);
}

export function start(e) {
  dialog('Iniciativa', (close) => {
    const val = {};
    return h(
      'form',
      {
        onsubmit: (ev) => {
          ev.preventDefault();
          e.ini = {};
          for (const c of party()) e.ini[c.id] = val[c.id] ?? roll('1d20').total + (c.init || 0);
          const byRef = {}; // los iguales comparten tirada, como dicen las reglas
          for (const m of e.cs) m.init = byRef[m.ref || m.id] ??= roll('1d20').total + (m.bonus || 0);
          e.round = 1;
          e.turn = entries(e)[0]?.id;
          e.at = 0;
          save('enc', e);
          sel = e.turn;
          close();
        },
      },
      h(
        'div.rejilla',
        party().map((c) =>
          field(
            c.name,
            input({
              type: 'number',
              ph: 'al azar',
              oninput: (v) => {
                val[c.id] = v;
              },
            }),
          ),
        ),
      ),
      h('footer', h('button.btn.pri', { type: 'submit' }, 'Empezar')),
    );
  });
}
export function next(e, d = 1) {
  const all = entries(e);
  if (!all.length) return;
  const alive = (x) => x.pc || x.vit.hp > 0;
  let i = all.findIndex((x) => x.id === e.turn);
  if (i < 0) i = (e.at ?? 0) - (d > 0 ? 1 : 0); // quien tenía el turno ya no está: sigue desde su hueco
  for (let k = 0; k < all.length; k++) {
    i += d;
    if (i >= all.length) {
      i = 0;
      e.round++;
    }
    if (i < 0) {
      if (e.round <= 1) {
        i = 0;
        break;
      }
      i = all.length - 1;
      e.round--;
    }
    if (alive(all[i])) break;
  }
  e.turn = all[i].id;
  e.at = i;
  sel = e.turn;
  save('enc', e);
}
const xpOf = (m) => creature(m.ref)?.xp ?? m.xp ?? 0;
function finish(e) {
  const down = e.cs.filter((m) => m.hp <= 0),
    xp = down.reduce((a, m) => a + xpOf(m), 0),
    k = party().length;
  const old = structuredClone(e);
  e.round = 0;
  delete e.turn;
  e.ini = {};
  e.cs = e.cs.filter((m) => m.hp > 0);
  save('enc', e);
  const t = toast(
    xp ? `${num(xp)} PX, ${num(Math.floor(xp / (k || 1)))} por personaje` : 'Combate terminado',
    { action: 'Deshacer', run: () => save('enc', old) },
  );
  const off = onChange((c) => {
    if (c === 'enc') {
      t.remove();
      off();
    }
  }); // deshacer más tarde pisaría lo nuevo
}

export function condMenu(at, x, done) {
  const names = S.srd.conditions.map((c) => c.name),
    has = (n) => x.vit.conds.find((c) => c === n || c.startsWith(n + ' '));
  menu(at, [
    {
      label: 'Concentración',
      on: x.vit.conc,
      icon: x.vit.conc ? 'ok' : null,
      run: () => {
        x.vit.conc = !x.vit.conc;
        done();
      },
    },
    null,
    ...names.map((n) => ({
      label: has(n) || n,
      on: !!has(n),
      icon: has(n) ? 'ok' : null,
      run: () => {
        const cur = has(n);
        if (n === 'Cansancio') {
          const k = cur ? (+cur.split(' ')[1] || 1) + 1 : 1;
          x.vit.conds = x.vit.conds.filter((c) => c !== cur);
          if (k <= 6) x.vit.conds.push('Cansancio ' + k);
        } else x.vit.conds = cur ? x.vit.conds.filter((c) => c !== cur) : [...x.vit.conds, n];
        done();
      },
    })),
  ]);
}
export function applyHp(e, x, d) {
  const c = x.m && creature(x.m.ref),
    con = x.pc
      ? conSave(x.pc)
      : +(c?.saves?.match(/Con ([+−-]\d+)/i)?.[1].replace('−', '-') ?? mod(c?.ab[2] ?? 10));
  hit(x.vit, x.max, d, x.name, con);
  saveEntry(e, x);
}

let sel = null;
export function view(root) {
  let fresh = true,
    live = true;
  const draw = () => {
    const e = fight(),
      all = entries(e),
      encs = list('enc');
    if (sel && !all.some((x) => x.id === sel)) sel = null;
    const done = (x) => {
      saveEntry(e, x);
      draw();
    };
    const row = (x) => {
      const v = x.vit,
        on = e?.round && e.turn === x.id,
        dying = x.pc && v.hp === 0;
      const conds = [v.conc && 'Concentración', ...v.conds].filter(Boolean);
      return h(
        'li',
        {
          'aria-current': on ? 'step' : null,
          class: [
            on && 'turno',
            x.id === sel && 'elegida',
            !x.pc && 'enemigo',
            !x.pc && v.hp <= 0 && 'muerto',
            x.m?.hidden && 'oculto',
          ]
            .filter(Boolean)
            .join(' '),
          onclick: (ev) => {
            if (ev.target.closest('button,input,a')) return;
            sel = sel === x.id ? null : x.id;
            draw();
          },
        },
        e?.round
          ? h('input.ini', {
              type: 'number',
              'aria-label': `Iniciativa de ${x.name}`,
              value: x.init ?? '',
              onchange: (ev) => {
                const n = ev.target.value === '' ? null : +ev.target.value;
                if (x.pc) (e.ini ||= {})[x.id] = n;
                else x.m.init = n;
                save('enc', e, { quiet: true });
              },
              onkeydown: (ev) => {
                if (ev.key === 'Enter') ev.target.blur();
              },
              onblur: later,
            })
          : null,
        h(
          'button.quien',
          {
            type: 'button',
            'aria-expanded': String(x.id === sel),
            onclick: () => {
              sel = sel === x.id ? null : x.id;
              draw();
            },
          },
          x.img
            ? h('img', { src: x.img, alt: '', referrerpolicy: 'no-referrer' })
            : icon(x.pc ? 'personajes' : 'bestiario'),
          h('b', x.name),
          x.m?.hidden && icon('ojono'),
        ),
        h(
          'dl.mini',
          h('div', h('dt', 'CA'), h('dd', String(x.ac))),
          x.pc && h('div', { title: 'Percepción pasiva' }, h('dt', 'PP'), h('dd', String(passive(x.pc)))),
        ),
        h(
          'div.estados',
          conds.map((c) =>
            h(
              'button.chapa',
              {
                type: 'button',
                onclick: (ev) => {
                  const r = S.srd.conditions.find((s) => c.startsWith(s.name));
                  menu(
                    ev.currentTarget,
                    [
                      r &&
                        h(
                          'div.nota',
                          r.text.split('\n').map((p) => h('p', p)),
                        ),
                      {
                        label: 'Quitar',
                        icon: 'x',
                        run: () => {
                          if (c === 'Concentración') v.conc = false;
                          else v.conds = v.conds.filter((k) => k !== c);
                          done(x);
                        },
                      },
                    ].filter(Boolean),
                  );
                },
              },
              c,
            ),
          ),
          ib('mas', `Estado de ${x.name}`, (ev) => condMenu(ev.currentTarget, x, () => done(x))),
        ),
        dying
          ? h(
              'div.muerte',
              [
                ['ok', 'Éxito', 'cura'],
                ['ko', 'Fallo', 'dano'],
              ].map(([k, t, c]) =>
                h(
                  'button.btn',
                  {
                    type: 'button',
                    class: c,
                    onclick: () => {
                      v[k] = ((v[k] || 0) + 1) % 4;
                      done(x);
                    },
                  },
                  `${t} ${v[k] || 0}`,
                ),
              ),
              ib('corazon', 'Curar 1', () => {
                applyHp(e, x, 1);
                draw();
              }),
            )
          : hpEdit(
              () => v,
              x.max,
              (d) => {
                applyHp(e, x, d);
                draw();
              },
              (t) => {
                v.temp = t;
                done(x);
              },
            ),
        x.m
          ? ib('puntos', `Más sobre ${x.name}`, (ev) =>
              menu(ev.currentTarget, [
                {
                  label: x.m.hidden ? 'Mostrar' : 'Ocultar',
                  icon: x.m.hidden ? 'ojo' : 'ojono',
                  run: () => {
                    x.m.hidden = !x.m.hidden;
                    done(x);
                  },
                },
                {
                  label: 'Editar',
                  icon: 'editar',
                  run: async () => {
                    const r = await ask(x.name, [
                      { k: 'name', label: 'Nombre', value: x.m.name, required: true },
                      { k: 'ac', label: 'CA', type: 'number', value: x.m.ac },
                      { k: 'max', label: 'PG máximos', type: 'number', min: 1, value: x.m.max },
                    ]);
                    if (r) {
                      const full = x.m.hp === x.m.max;
                      Object.assign(x.m, { name: r.name, ac: r.ac ?? x.m.ac, max: Math.max(1, r.max || 1) });
                      x.m.hp = full ? x.m.max : Math.min(x.m.hp, x.m.max);
                      done(x);
                    }
                  },
                },
                {
                  label: 'Otro igual',
                  icon: 'copiar',
                  run: () => {
                    join(creature(x.m.ref) || { ...x.m, id: x.m.ref, hp: x.m.max }, {
                      name: x.m.name.replace(/ \d+$/, ''),
                    });
                    draw();
                  },
                },
                {
                  label: 'Quitar',
                  icon: 'basura',
                  bad: true,
                  run: () => {
                    if (e.turn === x.id) next(e);
                    e.cs = e.cs.filter((m) => m.id !== x.id);
                    save('enc', e);
                    toast(`${x.name}: fuera`, {
                      action: 'Deshacer',
                      run: () => {
                        e.cs.push(x.m);
                        save('enc', e);
                      },
                    });
                  },
                },
              ]),
            )
          : h('i.hueco'),
        hpBar(v.hp, x.max, v.temp),
      );
    };
    const cur = all.find((x) => x.id === sel),
      diff =
        e &&
        difficulty(
          party().map((c) => c.level || 1),
          e.cs
            .filter((m) => m.hp > 0)
            .map(xpOf)
            .filter(Boolean),
        );
    const keep = [
      root.querySelector('.orden')?.scrollTop,
      root.querySelector('.detalle')?.scrollTop,
      root.querySelector('.detalle')?.dataset.id,
    ];
    const side = cur
      ? cur.pc
        ? sheet(cur.pc, { vitals: false })
        : creature(cur.m.ref)
          ? statblock(creature(cur.m.ref), { vitals: false })
          : h('p.linea', 'Ya no está en el bestiario')
      : null;
    const id = cur?.id || 'notas';
    const oldPane = root.querySelector('.detalle');
    const pane =
      !fresh && oldPane?.dataset.id === id && (!cur || cur.m || oldPane.contains(document.activeElement))
        ? oldPane
        : h(
            'div.detalle',
            { 'data-id': id },
            side ||
              richEditor(state().notes, (t) => save('state', { ...state(), notes: t }, { quiet: true }), {
                small: true,
                ph: 'Notas de la sesión',
              }),
          );
    root.replaceChildren(
      h(
        'div.mesa',
        h(
          'div.orden',
          h(
            'div.pestanas',
            { role: 'tablist' },
            h(
              'button',
              {
                type: 'button',
                role: 'tab',
                'aria-selected': String(!e),
                onclick: () => {
                  setState({ enc: null });
                  draw();
                },
              },
              'Grupo',
            ),
            encs.map((x) =>
              h(
                'button',
                {
                  type: 'button',
                  role: 'tab',
                  'aria-selected': String(x === e),
                  onclick: () => {
                    setState({ enc: x.id });
                    draw();
                  },
                  ondblclick: () => rename(x),
                },
                x.name,
              ),
            ),
            ib('mas', 'Preparar combate', async () => {
              const v = await ask('Combate', [{ k: 'name', label: 'Nombre', required: true }], 'Crear');
              if (v) {
                newFight(v.name);
                draw();
              }
            }),
          ),
          h(
            'div.mando',
            e
              ? [
                  e.round
                    ? [
                        ib('izq', 'Turno anterior', () => {
                          next(e, -1);
                          draw();
                        }),
                        h(
                          'button.btn.pri',
                          {
                            type: 'button',
                            title: 'Siguiente turno (N)',
                            onclick: () => {
                              next(e);
                              draw();
                            },
                          },
                          'Siguiente turno',
                          icon('der'),
                        ),
                        h('span.ronda', 'Ronda ', h('b', String(e.round))),
                      ]
                    : all.length > 0 && btn('Tirar iniciativa', () => start(e), { class: 'pri' }),
                  btn('Enemigo', pickEnemy, {}, 'mas'),
                  diff && h('span.dific', { class: 'd' + diff.rank }, diff.name),
                  ib('puntos', 'Más sobre el combate', (ev) =>
                    menu(
                      ev.currentTarget,
                      [
                        e.round > 0 && {
                          label: 'Terminar',
                          icon: 'ok',
                          run: () => {
                            finish(e);
                            draw();
                          },
                        },
                        {
                          label: 'Curar a los enemigos',
                          icon: 'corazon',
                          run: () => {
                            e.cs.forEach((m) =>
                              Object.assign(m, { hp: m.max, temp: 0, conds: [], conc: false }),
                            );
                            save('enc', e);
                            draw();
                          },
                        },
                        { label: 'Cambiar nombre', icon: 'editar', run: () => rename(e) },
                        {
                          label: 'Duplicar',
                          icon: 'copiar',
                          run: () => {
                            const x = structuredClone(e);
                            delete x.id;
                            x.name += ' (copia)';
                            x.round = 0;
                            x.cs.forEach((m) => {
                              m.id = uid();
                            });
                            setState({ enc: add('enc', x).id });
                            draw();
                          },
                        },
                        {
                          label: 'Borrar',
                          icon: 'basura',
                          bad: true,
                          run: () => {
                            setState({ enc: null });
                            del('enc', e.id);
                            draw();
                          },
                        },
                      ].filter(Boolean),
                    ),
                  ),
                ]
              : all.length > 0
                ? [
                    btn(
                      'Descanso largo',
                      () => {
                        longRest(party());
                        draw();
                      },
                      {},
                      'corazon',
                    ),
                    btn('Personajes', addCharacter, {}, 'mas'),
                  ]
                : null,
          ),
          all.length
            ? h('ol.filas-mesa', all.map(row))
            : h('div.vacio', btn('Añadir personajes', addCharacter, { class: 'pri' }, 'mas')),
        ),
        pane,
      ),
    );
    fresh = false;
    root.querySelector('.orden').scrollTop = keep[0] || 0;
    if (keep[2] === id) pane.scrollTop = keep[1] || 0;
    root.querySelector('.turno')?.scrollIntoView({ block: 'nearest' });
  };
  const rename = async (x) => {
    const v = await ask('Combate', [{ k: 'name', label: 'Nombre', value: x.name, required: true }]);
    if (v) {
      save('enc', { ...x, name: v.name });
      draw();
    }
  };
  const key = (ev) => {
    if (
      ev.key.toLowerCase() === 'n' &&
      !ev.ctrlKey &&
      !ev.metaKey &&
      !ev.altKey &&
      !ev.target.closest('input,textarea,select,[contenteditable=true],dialog') &&
      fight()?.round
    ) {
      next(fight());
      draw();
    }
  };
  addEventListener('keydown', key);
  draw();
  function later() {
    setTimeout(() => {
      if (live && !typing()) draw();
    }, 250);
  } // redibujar al salir del campo se comería el clic siguiente
  const typing = () =>
    root.contains(document.activeElement) && document.activeElement.matches('input,[contenteditable=true]');
  return {
    refresh: (c, i, remote) => {
      if (!['enc', 'chars', 'creatures', 'state'].includes(c)) return;
      if (remote && typing()) root.addEventListener('focusout', later, { once: true });
      else draw();
    },
    destroy: () => {
      live = false;
      removeEventListener('keydown', key);
    },
  };
}
