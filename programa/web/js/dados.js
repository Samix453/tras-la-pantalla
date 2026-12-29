// Tirador de dados. Todo se queda en tu pantalla salvo que pulses «Mostrar».
import { S, h, ib, btn, icon, list, get, save, sign, $, uid } from './nucleo.js';

const rnd = (n) => {
  const b = new Uint32Array(1),
    top = Math.floor(2 ** 32 / n) * n;
  do crypto.getRandomValues(b);
  while (b[0] >= top);
  return (b[0] % n) + 1;
};

/** «2d6+3», «4d6kh3», «1d20kl1», «2d6!» y sumas de lo anterior. */
export function roll(expr, die = rnd) {
  const src = expr
    .toLowerCase()
    .replace(/[−–]/g, '-')
    .replace(/\s+/g, '')
    .replace(/^d/, '1d')
    .replace(/([+-])d/g, '$11d');
  const terms = src.match(/[+-]?[^+-]+/g);
  if (!terms || terms.join('') !== src) throw new Error('Escribe algo como 2d6+3');
  let total = 0;
  const parts = [];
  for (const t of terms) {
    const m = t.match(/^([+-]?)(?:(\d+)d(\d+|%)(?:(kh|kl|k)(\d+))?(!)?|(\d+))$/);
    if (!m) throw new Error('Escribe algo como 2d6+3');
    const neg = m[1] === '-' ? -1 : 1;
    if (m[7]) {
      total += neg * +m[7];
      parts.push({ n: neg * +m[7] });
      continue;
    }
    const n = +m[2],
      faces = m[3] === '%' ? 100 : +m[3];
    if (n < 1 || n > 200 || faces < 2 || faces > 1000) throw new Error('Demasiados dados');
    const ds = [];
    for (let i = 0; i < n; i++) {
      let v = die(faces);
      ds.push({ v, on: true });
      for (let k = 0; m[6] && v === faces && k < 50; k++) ds.push({ v: (v = die(faces)), on: true });
    }
    if (m[4]) {
      const keep = Math.min(+m[5], ds.length),
        s = [...ds].sort((a, b) => (m[4] === 'kl' ? a.v - b.v : b.v - a.v));
      s.slice(keep).forEach((d) => {
        d.on = false;
      });
    }
    total += neg * ds.reduce((a, d) => a + (d.on ? d.v : 0), 0);
    parts.push({ faces, neg: neg < 0, ds });
  }
  return { total, parts };
}
export const average = (expr) => {
  let t = 0;
  for (const m of expr.replace(/\s/g, '').matchAll(/([+-]?)(\d*)d(\d+)|([+-]?\d+)(?!d|\d)/g))
    t += m[3] ? ((m[1] === '-' ? -1 : 1) * (+m[2] || 1) * (+m[3] + 1)) / 2 : +m[4];
  return Math.floor(t);
};

let mode = 0; // −1 desventaja, 1 ventaja
const log = () => get('rolls', 'log') || { id: 'log', items: [] };
const listeners = [];

/** Tira y apunta. Devuelve el total. */
export function throwDice(expr, label = '') {
  let e = expr;
  if (mode && /(^|[^\d])1?d20(?!\d|k)/.test(e)) {
    e = e.replace(/(^|[^\d])1?d20(?!\d|k)/, (_, p) => `${p}2d20${mode > 0 ? 'kh1' : 'kl1'}`);
    setMode(0);
  }
  const r = roll(e),
    l = log();
  const d20 = r.parts.find((p) => p.faces === 20)?.ds.filter((d) => d.on) || [];
  l.items = [
    {
      id: uid(),
      label,
      expr: expr.replace(/\s+/g, ''),
      total: r.total,
      parts: r.parts,
      crit: d20.length === 1 ? (d20[0].v === 20 ? 1 : d20[0].v === 1 ? -1 : 0) : 0,
      t: Date.now(),
    },
    ...l.items,
  ].slice(0, 60);
  save('rolls', l, { quiet: true });
  openTray(true);
  drawLog(true);
  return r.total;
}
function setMode(m) {
  mode = m;
  listeners.forEach((f) => f());
}

/** Convierte «+9 a impactar» y «(3d6 + 5)» en botones. */
export function dicey(text, label) {
  const out = [];
  let last = 0;
  for (const m of text.matchAll(/([+−-]\d+) a impactar|(\d+d\d+(?:\s*[+−-]\s*\d+(?!d))?)/g)) {
    out.push(text.slice(last, m.index));
    const e = m[1] ? '1d20' + m[1].replace('−', '-') : m[2].replace('−', '-');
    out.push(
      h(
        'button.tirar',
        {
          type: 'button',
          'aria-label': 'Tirar ' + e,
          onclick: (ev) => {
            ev.stopPropagation();
            throwDice(e, label);
          },
        },
        m[1] || m[2],
      ),
    );
    last = m.index + (m[1] || m[2]).length;
  }
  out.push(text.slice(last));
  return out;
}
/** Botón de bonificador que tira 1d20. */
export const check = (n, label, text) =>
  h(
    'button.tirar',
    {
      type: 'button',
      'aria-label': `${label}: tirar`,
      onclick: (ev) => {
        ev.stopPropagation();
        throwDice('1d20' + (n < 0 ? n : '+' + n), label);
      },
    },
    text ?? sign(n),
  );

const SHAPE = {
  4: 'M12 3L22 20H2z',
  6: 'M4 4h16v16H4z',
  8: 'M12 1l10 11-10 11L2 12z',
  10: 'M12 1l10 9-10 13L2 10z',
  12: 'M12 1.500l10 7.300-3.800 11.700H5.800L2 8.800z',
  20: 'M12 1l10 5.500v11L12 23 2 17.500v-11z',
  100: 'M12 1a11 11 0 100 22 11 11 0 000-22z',
};
const die = (faces, text, cls = '') => {
  const s = h('span.dado', { class: cls });
  s.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SHAPE[faces] || SHAPE[100]}"/></svg>`;
  s.append(h('b', String(text)));
  return s;
};

let tray, logBox, inp;
function drawLog(fresh) {
  if (!logBox) return;
  logBox.replaceChildren(
    ...log().items.map((r, i) =>
      h(
        'li',
        { class: (fresh && !i ? 'nueva ' : '') + (r.crit > 0 ? 'critico' : r.crit < 0 ? 'pifia' : '') },
        h(
          'div',
          h('span', r.label || r.expr),
          h(
            'div.caras',
            r.parts.flatMap((p) =>
              p.ds ? p.ds.map((d) => die(p.faces, d.v, d.on ? '' : 'fuera')) : [h('span', sign(p.n))],
            ),
          ),
        ),
        h('strong', String(r.total)),
        S.c &&
          ib('pantalla', 'Mostrar a los jugadores', () => {
            const s = get('shared', 'shared') || { id: 'shared' };
            s.roll = { id: uid(), label: r.label, total: r.total, crit: r.crit };
            save('shared', s, { wait: 0 });
          }),
      ),
    ),
  );
}
export function openTray(on = !document.body.classList.contains('con-dados')) {
  if (!tray) build();
  document.body.classList.toggle('con-dados', on);
  tray.inert = !on;
  localStorage.dados = on ? 1 : '';
  if (on) drawLog();
}
function build() {
  const pool = {};
  const go = () => {
    const e = inp.value.trim();
    if (!e) return;
    try {
      throwDice(e);
      inp.value = '';
      for (const k in pool) delete pool[k];
      inp.setCustomValidity('');
    } catch (x) {
      inp.setCustomValidity(x.message);
      inp.reportValidity();
    }
  };
  inp = h('input', {
    type: 'text',
    'aria-label': 'Tirada',
    placeholder: '2d6+3',
    autocomplete: 'off',
    oninput: () => inp.setCustomValidity(''),
  });
  const push = (n) => {
    const m = inp.value.match(new RegExp(`(^|\\+)(\\d*)d${n}(?!\\d|k)`));
    inp.value = m
      ? inp.value.replace(m[0], `${m[1]}${(+m[2] || 1) + 1}d${n}`)
      : (inp.value ? inp.value + '+' : '') + `1d${n}`;
    inp.setCustomValidity('');
  };
  const adv = h('div.par', { role: 'group' });
  const drawAdv = () =>
    adv.replaceChildren(
      ...[
        [1, 'Ventaja'],
        [-1, 'Desventaja'],
      ].map(([v, t]) =>
        h(
          'button.btn',
          { type: 'button', 'aria-pressed': String(mode === v), onclick: () => setMode(mode === v ? 0 : v) },
          t,
        ),
      ),
    );
  listeners.push(drawAdv);
  drawAdv();
  logBox = h('ol.tiradas');
  tray = h(
    'aside.bandeja',
    { 'aria-label': 'Dados' },
    h(
      'div.dados',
      [4, 6, 8, 10, 12, 20, 100].map((n) =>
        h('button', { type: 'button', 'aria-label': `Añadir d${n}`, onclick: () => push(n) }, die(n, n)),
      ),
    ),
    adv,
    h(
      'form.par',
      {
        onsubmit: (e) => {
          e.preventDefault();
          go();
        },
      },
      inp,
      h('button.btn.pri', { type: 'submit' }, 'Tirar'),
    ),
    logBox,
    h(
      'footer',
      ib('basura', 'Vaciar tiradas', () => {
        save('rolls', { id: 'log', items: [] }, { quiet: true });
        drawLog();
      }),
      ib('x', 'Cerrar dados', () => openTray(false)),
    ),
  );
  document.body.append(tray);
}
export const refreshLog = () => drawLog();
