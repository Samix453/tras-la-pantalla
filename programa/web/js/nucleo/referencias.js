// Enlaces entre elementos («lore:123»), buscador y relaciones.
import { $, norm, clamp, h } from './basico.js';
import { S, list, get, add } from './datos.js';
import { dialog, ask } from './ventanas.js';

export const LORE = ['PNJ', 'Lugar', 'Facción', 'Misión', 'Objeto', 'Dios', 'Suceso', 'Secreto', 'Sesión'];
const ROUTE = {
  chars: 'personajes',
  lore: 'mundo',
  docs: 'documentos',
  sheets: 'hojas',
  maps: 'mapa',
  creatures: 'bestiario',
  monsters: 'bestiario',
  items: 'arsenal',
  magic: 'arsenal',
  gear: 'arsenal',
  spells: 'conjuros',
};
const SRDCOLL = { monsters: 'monsters', magic: 'magic', gear: 'items', spells: 'spells' };
export const deref = (ref) => {
  const i = (ref || '').indexOf(':'),
    c = ref?.slice(0, i),
    id = ref?.slice(i + 1);
  return SRDCOLL[c] ? S.srd[SRDCOLL[c]].find((x) => x.id === id) : ROUTE[c] ? get(c, id) : null;
};
export const kindOf = (ref) => {
  const c = ref.split(':')[0];
  return c === 'lore'
    ? deref(ref)?.type || 'PNJ'
    : {
        chars: 'Personaje',
        docs: 'Documento',
        sheets: 'Hoja',
        maps: 'Mapa',
        creatures: 'Criatura',
        monsters: 'Criatura',
        items: 'Arsenal',
        magic: 'Arsenal',
        gear: 'Arsenal',
        spells: 'Conjuro',
      }[c];
};
export const hrefOf = (ref) => {
  const [c, id] = ref.split(':');
  return `#/${ROUTE[c]}/${id}`;
};
export const go = (ref) => {
  location.hash = ref.includes(':') ? hrefOf(ref) : '#/' + ref;
};
let srdIndex;
/** Todo lo que se puede buscar o enlazar. */
export function everything(withSrd = true) {
  const own = ['chars', 'lore', 'docs', 'sheets', 'maps', 'creatures', 'items'].flatMap((c) =>
    list(c).map((x) => ({ ref: `${c}:${x.id}`, name: x.name || 'Sin nombre' })),
  );
  srdIndex ||= Object.entries(SRDCOLL).flatMap(([c, k]) =>
    S.srd[k].map((x) => ({ ref: `${c}:${x.id}`, name: x.name })),
  );
  return withSrd ? own.concat(srdIndex) : own;
}
export function search(q, pool = everything(), max = 30) {
  const n = norm(q).trim();
  if (!n) return pool.slice(0, max);
  const words = n.split(/\s+/);
  return pool
    .map((x) => {
      const m = norm(x.name);
      return [
        !words.every((w) => m.includes(w))
          ? 0
          : m === n
            ? 4
            : m.startsWith(n)
              ? 3
              : m.includes(' ' + n)
                ? 2
                : 1,
        x,
      ];
    })
    .filter((x) => x[0])
    .sort((a, b) => b[0] - a[0] || a[1].name.length - b[1].name.length)
    .slice(0, max)
    .map((x) => x[1]);
}
/** Buscador emergente: devuelve la referencia elegida o null. */
export function pick(title, pool, { create } = {}) {
  return new Promise((done) => {
    let out = null,
      sel = 0,
      res = [];
    const d = dialog(title, (close) => {
      const ul = h('div.resultados', { role: 'listbox' });
      const choose = (r) => {
        out = r;
        close();
      };
      const draw = () => {
        res = search(q.value, pool);
        if (create && q.value.trim() && !res.some((r) => norm(r.name) === norm(q.value.trim())))
          res.push({ name: `Crear «${q.value.trim()}»`, make: q.value.trim() });
        sel = clamp(sel, 0, Math.max(0, res.length - 1));
        ul.replaceChildren(
          ...res.map((r, i) =>
            h(
              'button',
              {
                type: 'button',
                role: 'option',
                class: i === sel ? 'on' : '',
                'aria-selected': String(i === sel),
                onclick: () => choose(r),
              },
              h('span', r.name),
              r.ref && h('small', kindOf(r.ref)),
            ),
          ),
        );
      };
      const q = h('input', {
        type: 'search',
        'aria-label': 'Buscar',
        autocomplete: 'off',
        oninput: () => {
          sel = 0;
          draw();
        },
        onkeydown: (e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            sel = clamp(sel + (e.key === 'ArrowDown' ? 1 : -1), 0, res.length - 1);
            draw();
            $('.on', ul)?.scrollIntoView({ block: 'nearest' });
          }
          if (e.key === 'Enter' && res[sel]) {
            e.preventDefault();
            choose(res[sel]);
          }
        },
      });
      draw();
      return h('div', q, ul);
    });
    d.addEventListener('close', () => done(out));
  });
}

/** Vínculos con nombre más las menciones [[ ]] de los textos. */
export function edges() {
  const out = list('links')
    .filter((l) => deref(l.a) && deref(l.b))
    .map((l) => ({ a: l.a, b: l.b, label: l.label, id: l.id }));
  const seen = new Set(out.flatMap((l) => [l.a + '|' + l.b, l.b + '|' + l.a]));
  for (const c of ['lore', 'docs', 'chars'])
    for (const x of list(c)) {
      const a = `${c}:${x.id}`;
      for (const m of ((x.body || '') + (x.notes || '')).matchAll(/data-ref="([\w:-]+)"/g)) {
        if (m[1] === a || seen.has(a + '|' + m[1]) || !deref(m[1])) continue;
        seen.add(a + '|' + m[1]);
        seen.add(m[1] + '|' + a);
        out.push({ a, b: m[1] });
      }
    }
  return out;
}
export async function addLink(a) {
  const r = await pick(
    'Vincular con',
    everything(false)
      .filter((x) => x.ref !== a)
      .concat(everything().filter((x) => x.ref.startsWith('monsters:'))),
    { create: true },
  );
  if (!r) return;
  const b = r.make ? 'lore:' + add('lore', { type: 'PNJ', name: r.make }).id : r.ref;
  const l = await ask('Vínculo', [{ k: 'label', label: 'Relación', list: 'relaciones' }], 'Vincular');
  if (l) add('links', { a, b, label: l.label });
}
