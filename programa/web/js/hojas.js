// Hoja de cálculo: fórmulas, formato, relleno, ordenar, pestañas, Excel y Google Sheets.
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
  select,
  menu,
  go,
  download,
  api,
  oops,
  ask,
  pickFile,
  debounce,
  clamp,
  num,
  $,
  $$,
} from './nucleo.js';
import { split } from './lista.js';
import {
  evaluate,
  isErr,
  cycle,
  noRef,
  colName,
  colNum,
  parseRef,
  refName,
  toNum,
  shift,
  moveRefs,
  renameTab,
  toExcel,
  NAMES,
} from './formulas.js';
import { fromGoogle, regoogle } from './mundo.js';

const fh = { q: '' };
const newTab = (n) => ({ name: 'Hoja ' + n, cells: {}, cols: {} });
const TINTS = ['', '#5a2a26', '#5a4320', '#4d4a1f', '#274a30', '#1f4550', '#2c3a62', '#4a2f5a', '#3a3d40'];

/** Calcula una pestaña con memoria; las fórmulas pueden mirar otras pestañas. */
export function calc(tabs) {
  const memo = new Map(),
    busy = new Set();
  const get = (i) => (ref, tab) => {
    const k = tab == null ? i : tabs.findIndex((t) => t.name.toLowerCase() === tab.toLowerCase());
    if (k < 0) throw noRef();
    const key = k + '!' + ref;
    if (memo.has(key)) {
      const v = memo.get(key);
      if (isErr(v)) throw v;
      return v;
    }
    const raw = tabs[k].cells[ref]?.v ?? '';
    if (typeof raw !== 'string' || raw[0] !== '=' || raw.length < 2) {
      const n = toNum(raw),
        v =
          n ??
          (/^(verdadero|true)$/i.test(raw)
            ? true
            : /^(falso|false)$/i.test(raw)
              ? false
              : typeof raw === 'string' && raw[0] === "'"
                ? raw.slice(1)
                : raw);
      memo.set(key, v);
      return v;
    }
    if (busy.has(key)) throw cycle();
    busy.add(key);
    let v;
    try {
      v = evaluate(raw.slice(1), get(k));
    } catch (e) {
      if (!isErr(e)) throw e;
      v = e;
    }
    busy.delete(key);
    memo.set(key, v);
    if (isErr(v)) throw v;
    return v;
  };
  return (i) => (ref) => {
    try {
      return get(i)(ref);
    } catch (e) {
      if (isErr(e)) return e;
      throw e;
    }
  };
}
export function show(v, f) {
  if (isErr(v)) return v.message;
  if (typeof v === 'boolean') return v ? 'VERDADERO' : 'FALSO';
  if (typeof v !== 'number') return v;
  if (f === '%') return num(v * 100) + ' %';
  if (f === 'po') return num(v) + ' po';
  if (f === '0.00') return v.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return Math.abs(v) >= 1e15 ? String(v) : String(+v.toFixed(10)).replace('.', ',');
}

export function view(root, id) {
  const cur = get('sheets', id),
    open = (x) => go('sheets:' + x.id);
  const blank = () => open(add('sheets', { name: '', tabs: [newTab(1)] }));
  const excel = async () => {
    try {
      const f = await pickFile('.xlsx,.csv');
      if (!f) return;
      const tabs = /\.csv$/i.test(f.name)
        ? [{ ...newTab(1), cells: csv(await f.text()) }]
        : (await api('xlsx-in', { body: f })).tabs;
      open(add('sheets', { name: f.name.replace(/\.\w+$/, ''), tabs }));
    } catch (e) {
      oops(e);
    }
  };
  const opts = [
    ['En blanco', 'hojas', blank],
    ['Desde Excel', 'subirA', excel],
    ['Desde Google', 'enlace', fromGoogle],
  ];
  let detail, grid;
  const nm = debounce(() => {
    save('sheets', cur, { quiet: true });
    draw(true);
  }, 150);
  if (cur) {
    grid = makeGrid(cur, (e) =>
      menu(e.currentTarget, [
        ...(cur.src
          ? [
              {
                label: 'Traer cambios de Google',
                icon: 'refrescar',
                run: () => regoogle('sheets', cur, () => view(root, id)),
              },
              {
                label: 'Abrir en Google',
                icon: 'enlace',
                run: () => openWeb(cur.src),
              },
              null,
            ]
          : []),
        { label: 'Descargar Excel', icon: 'bajarA', run: () => toXlsx(cur) },
        {
          label: 'Descargar CSV',
          icon: 'bajarA',
          run: () => download(new Blob(['\ufeff' + grid.csv()], { type: 'text/csv' }), cur.name + '.csv'),
        },
        null,
        {
          label: 'Duplicar',
          icon: 'copiar',
          run: () => {
            const { id: _, ...x } = structuredClone(cur);
            open(add('sheets', { ...x, name: cur.name + ' (copia)' }));
          },
        },
        {
          label: 'Borrar',
          icon: 'basura',
          bad: true,
          run: () => {
            del('sheets', cur.id);
            location.hash = '#/hojas';
          },
        },
      ]),
    );
    detail = h(
      'article.entrada.hoja-calculo',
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
      grid.el,
    );
  }
  const draw = (listOnly) =>
    split(root, {
      coll: 'hojas',
      filt: fh,
      cur,
      redraw: () => draw(true),
      href: (x) => '#/hojas/' + x.id,
      rows: list('sheets')
        .filter((x) => norm(x.name).includes(norm(fh.q)))
        .sort(byName),
      row: (x) => [h('span', x.name || 'Sin nombre')],
      tools: [],
      add: [
        'Crear hoja',
        (e) =>
          menu(
            e.currentTarget,
            opts.map(([label, ic, run]) => ({ label, icon: ic, run })),
          ),
      ],
      detail: listOnly === true ? null : detail,
      empty: h(
        'div.inicio',
        opts.map(([l, ic, f]) => btn(l, f, {}, ic)),
      ),
    });
  draw();
  if (cur && !cur.name) $('.nombre', root)?.focus();
  else grid?.focus();
  return {
    refresh: (c, i, remote) => {
      if (c === 'sheets') i === id && remote ? view(root, id) : draw(true);
    },
    destroy: () => grid?.destroy(),
  };
}
function csv(t) {
  const first = t.split('\n')[0],
    sep = [';', '\t', ','].sort((a, b) => first.split(b).length - first.split(a).length)[0];
  return toCells(parseSep(t.replace(/^\ufeff/, ''), sep));
}
export function parseSep(t, sep) {
  const rows = [[]];
  let c = '',
    q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) {
      if (ch === '"' && t[i + 1] === '"') {
        c += '"';
        i++;
      } else if (ch === '"') q = false;
      else c += ch;
    } else if (ch === '"' && !c) q = true;
    else if (ch === sep) {
      rows.at(-1).push(c);
      c = '';
    } else if (ch === '\n') {
      rows.at(-1).push(c);
      rows.push([]);
      c = '';
    } else if (ch !== '\r') c += ch;
  }
  rows.at(-1).push(c);
  if (rows.length > 1 && rows.at(-1).join('') === '') rows.pop();
  return rows;
}
const toCells = (rows) =>
  Object.fromEntries(
    rows.flatMap((w, r) => w.map((v, c) => [refName(r, c), { v }])).filter((x) => x[1].v !== ''),
  );
async function toXlsx(s) {
  const value = calc(s.tabs);
  const tabs = s.tabs.map((t, i) => ({
    name: t.name,
    cols: t.cols,
    cells: Object.fromEntries(
      Object.entries(t.cells).map(([k, c]) => {
        const v = value(i)(k),
          o = { ...c, r: isErr(v) ? v.message : typeof v === 'boolean' ? show(v) : v };
        if (typeof c.v === 'string' && c.v[0] === '=' && !/\b(DADOS|MODIFICADOR)\(/i.test(c.v))
          try {
            o.x = toExcel(c.v.slice(1));
          } catch {
            /* fórmula a medias: va su valor */
          }
        return [k, o];
      }),
    ),
  }));
  try {
    download(await api('xlsx-out', { body: { tabs }, raw: true }), s.name + '.xlsx');
  } catch (e) {
    oops(e);
  }
}

function makeGrid(sheet, more) {
  let ti = 0,
    a = [0, 0],
    b = [0, 0],
    editing = null,
    tds = [],
    value,
    undo = [],
    redo = [],
    drag = null,
    clip = null;
  const tab = () => sheet.tabs[ti],
    cell = (k) => tab().cells[k];
  const size = () => {
    let R = 60,
      C = 16;
    for (const k in tab().cells) {
      const [r, c] = parseRef(k);
      R = Math.max(R, r + 15);
      C = Math.max(C, c + 3);
    }
    return [Math.min(2000, R + (tab().more || 0)), Math.min(78, C)];
  };
  const box = () => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])];
  const each = (f) => {
    const [r0, c0, r1, c1] = box();
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) f(refName(r, c), r, c);
  };
  const store = () => save('sheets', sheet, { quiet: true, wait: 400 });
  const act = (f) => {
    undo.push(JSON.stringify(sheet.tabs));
    if (undo.length > 80) undo.shift();
    redo = [];
    f();
    store();
  };
  const time = (from, to) => {
    if (!from.length) return;
    to.push(JSON.stringify(sheet.tabs));
    sheet.tabs = JSON.parse(from.pop());
    ti = Math.min(ti, sheet.tabs.length - 1);
    store();
    build();
  };
  const put = (k, v) => {
    const c = tab().cells[k];
    if (v === '' && (!c || Object.keys(c).length <= 1)) delete tab().cells[k];
    else tab().cells[k] = { ...c, v };
  };

  const bar = h('input.formula', {
    type: 'text',
    'aria-label': 'Contenido',
    autocomplete: 'off',
    spellcheck: 'false',
  });
  const at = h('span.ref'),
    wrap = h('div.rejas', { tabindex: '0', 'aria-label': 'Celdas' }),
    tabsBox = h('div.pestanas', { role: 'tablist' }),
    total = h('span.resumen'),
    hint = h(
      'datalist',
      { id: 'formulas' },
      NAMES.map((n) => h('option', { value: '=' + n + '(' })),
    );
  const T = (ic, label, fn) =>
    h(
      'button.ib',
      {
        type: 'button',
        title: label,
        'aria-label': label,
        onmousedown: (e) => e.preventDefault(),
        onclick: fn,
      },
      typeof ic === 'string' && ic.length < 3 ? h('b', ic) : typeof ic === 'string' ? icon(ic) : ic,
    );
  const fmt = (k, v) =>
    act(() => {
      const on = typeof v === 'function' ? v(cell(refName(a[0], a[1]))?.[k]) : v;
      each((x) => {
        const c = { v: '', ...cell(x) };
        on ? (c[k] = on) : delete c[k];
        if (c.v === '' && Object.keys(c).length === 1) delete tab().cells[x];
        else tab().cells[x] = c;
      });
      paint();
    });
  const flip = (k) => fmt(k, (v) => !v);
  const swatch = (k, label, ic) =>
    T(ic, label, (e) =>
      menu(e.currentTarget, [
        h(
          'div.colores',
          (k === 'bg'
            ? TINTS.slice(1)
            : ['#d9604f', '#d98a3d', '#c9a63f', '#5fa36a', '#5b93c9', '#a07cc5', '#8b8f94']
          ).map((x) =>
            h('button', {
              type: 'button',
              'data-cierra': '',
              'aria-label': 'Color ' + x,
              style: { background: x },
              onclick: () => fmt(k, x),
            }),
          ),
          h('input', {
            type: 'color',
            'aria-label': 'Otro color',
            onchange: (ev) => fmt(k, ev.target.value),
          }),
        ),
        { label: 'Quitar', icon: 'x', run: () => fmt(k, null) },
      ]),
    );
  const eachF = (t, fn) => {
    for (const c of Object.values(t.cells)) if (typeof c.v === 'string' && c.v[0] === '=') c.v = fn(c.v);
  };
  const shiftAll = (axis, i, n) =>
    act(() => {
      const out = {};
      for (const [k, c] of Object.entries(tab().cells)) {
        let [r, q] = parseRef(k);
        const p = axis === 'r' ? r : q;
        if (n < 0 && p >= i && p < i - n) continue;
        if (p >= i) axis === 'r' ? (r += n) : (q += n);
        out[refName(r, q)] = c;
      }
      tab().cells = out;
      if (axis === 'c') {
        const w = {};
        for (const [k, v] of Object.entries(tab().cols)) {
          if (n < 0 && +k >= i && +k < i - n) continue;
          w[+k >= i ? +k + n : k] = v;
        }
        tab().cols = w;
      }
      const here = tab().name.toLowerCase();
      sheet.tabs.forEach((t, j) =>
        eachF(t, (f) => moveRefs(f, axis, i, n, (x) => (x == null ? j === ti : x.toLowerCase() === here))),
      );
      build();
    });
  const sort = (d) => {
    const [r0, c0, r1, c1] = a.join() === b.join() ? region() : box();
    act(() => {
      const val = value(ti),
        key = a[1],
        rows = [];
      for (let r = r0; r <= r1; r++)
        rows.push({
          k: val(refName(r, key)),
          r,
          w: Array.from({ length: c1 - c0 + 1 }, (_, i) => cell(refName(r, c0 + i))),
        });
      const head =
          (rows.length > 1 &&
            typeof rows[0].k === 'string' &&
            rows.slice(1).some((x) => typeof x.k === 'number')) ||
          rows[0].w.some((c) => c?.b)
            ? rows.shift()
            : null,
        em = (x) => x === '' || x == null || isErr(x);
      rows.sort(
        (x, y) =>
          em(x.k) - em(y.k) ||
          (em(x.k)
            ? 0
            : d *
              (typeof x.k === 'number' && typeof y.k === 'number'
                ? x.k - y.k
                : String(x.k).localeCompare(String(y.k), 'es', { numeric: true }))),
      );
      if (head) rows.unshift(head);
      rows.forEach((x, i) =>
        x.w.forEach((c, j) => {
          const k = refName(r0 + i, c0 + j);
          if (c)
            tab().cells[k] =
              typeof c.v === 'string' && c.v[0] === '=' ? { ...c, v: shift(c.v, r0 + i - x.r, 0) } : c;
          else delete tab().cells[k];
        }),
      );
      paint();
    });
  };
  const region = () => {
    const has = (r, c) => {
      const x = cell(refName(r, c));
      return x && x.v !== '';
    };
    let [r0, c0] = a,
      [r1, c1] = a,
      g = true;
    while (g) {
      g = false;
      const row = (r) => {
          for (let c = c0; c <= c1; c++) if (has(r, c)) return true;
        },
        col = (c) => {
          for (let r = r0; r <= r1; r++) if (has(r, c)) return true;
        };
      if (r0 && row(r0 - 1)) {
        r0--;
        g = true;
      }
      if (row(r1 + 1)) {
        r1++;
        g = true;
      }
      if (c0 && col(c0 - 1)) {
        c0--;
        g = true;
      }
      if (col(c1 + 1)) {
        c1++;
        g = true;
      }
    }
    return [r0, c0, r1, c1];
  };
  const quick = (f) => {
    const [r0, c0, r1, c1] = box();
    if (r0 === r1 && c0 === c1) {
      let r = r0 - 1;
      while (
        r >= 0 &&
        toNum(value(ti)(refName(r, c0))) != null &&
        cell(refName(r, c0))?.v !== '' &&
        cell(refName(r, c0))
      )
        r--;
      edit(`=${f}(${r + 1 < r0 ? refName(r + 1, c0) + ':' + refName(r0 - 1, c0) : ''})`);
    } else
      act(() => {
        for (let c = c0; c <= c1; c++) put(refName(r1 + 1, c), `=${f}(${refName(r0, c)}:${refName(r1, c)})`);
        paint();
      });
  };
  const tools = h(
    'div.barra',
    { role: 'toolbar', 'aria-label': 'Formato de celdas' },
    h(
      'div',
      T('deshacer', 'Deshacer', () => time(undo, redo)),
      T('rehacer', 'Rehacer', () => time(redo, undo)),
    ),
    h(
      'div',
      T('B', 'Negrita', () => flip('b')),
      T(h('b', { style: { fontStyle: 'italic' } }, 'I'), 'Cursiva', () => flip('i')),
      swatch('c', 'Color', h('b', { style: { borderBottom: '3px solid var(--mal)' } }, 'A')),
      swatch('bg', 'Fondo', 'pincel'),
    ),
    h(
      'div',
      select(
        [
          ['', 'Formato'],
          ['n', 'Normal'],
          ['0.00', '0,00'],
          ['%', '%'],
          ['po', 'po'],
        ],
        '',
        (v, el) => {
          if (v) fmt('f', v === 'n' ? null : v);
          el.value = '';
        },
        { 'aria-label': 'Formato de número' },
      ),
      select(
        [
          ['', 'Alinear'],
          ['left', 'Izquierda'],
          ['center', 'Centro'],
          ['right', 'Derecha'],
        ],
        '',
        (v, el) => {
          if (v) fmt('al', v);
          el.value = '';
        },
        { 'aria-label': 'Alinear' },
      ),
    ),
    h(
      'div',
      T('Σ', 'Calcular', (e) =>
        menu(
          e.currentTarget,
          [
            ['Suma', 'SUMA'],
            ['Promedio', 'PROMEDIO'],
            ['Máximo', 'MAX'],
            ['Mínimo', 'MIN'],
            ['Contar', 'CONTAR'],
          ].map(([l, f]) => ({ label: l, run: () => quick(f) })),
        ),
      ),
      T('azar', 'Ordenar', (e) =>
        menu(e.currentTarget, [
          { label: 'De menor a mayor', icon: 'subir', run: () => sort(1) },
          { label: 'De mayor a menor', icon: 'bajar', run: () => sort(-1) },
        ]),
      ),
      T('hojas', 'Filas y columnas', (e) => rc(e.currentTarget)),
      h('button.ib', { type: 'button', title: 'Más', 'aria-label': 'Más', onclick: more }, icon('puntos')),
    ),
  );
  const rc = (where) => {
    const [r0, c0, r1, c1] = box(),
      nr = r1 - r0 + 1,
      nc = c1 - c0 + 1;
    menu(where, [
      { label: 'Insertar fila encima', icon: 'mas', run: () => shiftAll('r', r0, nr) },
      { label: 'Insertar fila debajo', icon: 'mas', run: () => shiftAll('r', r1 + 1, nr) },
      { label: 'Insertar columna a la izquierda', icon: 'mas', run: () => shiftAll('c', c0, nc) },
      { label: 'Insertar columna a la derecha', icon: 'mas', run: () => shiftAll('c', c1 + 1, nc) },
      null,
      { label: nr > 1 ? 'Quitar filas' : 'Quitar fila', icon: 'basura', run: () => shiftAll('r', r0, -nr) },
      {
        label: nc > 1 ? 'Quitar columnas' : 'Quitar columna',
        icon: 'basura',
        run: () => shiftAll('c', c0, -nc),
      },
      null,
      {
        label: tab().fix ? 'Soltar primera fila' : 'Fijar primera fila',
        run: () => {
          act(() => {
            tab().fix = !tab().fix;
          });
          build();
        },
      },
    ]);
  };

  function build() {
    const [R, C] = size(),
      t = tab();
    const table = h(
      'table',
      { class: t.fix ? 'fija' : '' },
      h(
        'colgroup',
        h('col', { style: { width: '3.2em' } }),
        Array.from({ length: C }, (_, c) => h('col', { style: { width: (t.cols[c] || 110) + 'px' } })),
      ),
    );
    table.style.width = `calc(3.2em + ${Array.from({ length: C }, (_, c) => t.cols[c] || 110).reduce((x, y) => x + y, 0)}px)`;
    table.append(
      h(
        'thead',
        h(
          'tr',
          h('th'),
          Array.from({ length: C }, (_, c) => h('th', { 'data-c': c }, colName(c), h('i', { 'data-w': c }))),
        ),
      ),
    );
    tds = [];
    const body = h('tbody');
    for (let r = 0; r < R; r++) {
      const tr = document.createElement('tr'),
        th = document.createElement('th');
      th.textContent = r + 1;
      th.dataset.r = r;
      tr.append(th);
      tds[r] = [];
      for (let c = 0; c < C; c++) {
        const td = document.createElement('td');
        tds[r][c] = td;
        tr.append(td);
      }
      body.append(tr);
    }
    table.append(body);
    const sc = [wrap.scrollTop, wrap.scrollLeft];
    wrap.replaceChildren(
      table,
      R < 2000
        ? btn('50 filas más', () => {
            tab().more = (tab().more || 0) + 50;
            store();
            build();
          })
        : '',
    );
    wrap.scrollTop = sc[0];
    wrap.scrollLeft = sc[1];
    a = [Math.min(a[0], R - 1), Math.min(a[1], C - 1)];
    b = [Math.min(b[0], R - 1), Math.min(b[1], C - 1)];
    paint();
    tabsBox.replaceChildren(
      ...sheet.tabs.map((x, i) =>
        h(
          'button',
          {
            type: 'button',
            role: 'tab',
            'aria-selected': String(i === ti),
            onclick: () => {
              if (i !== ti) {
                ti = i;
                a = [0, 0];
                b = [0, 0];
                build();
              }
            },
            oncontextmenu: (e) => {
              e.preventDefault();
              tabMenu(e.currentTarget, i);
            },
            ondblclick: (e) => tabMenu(e.currentTarget, i),
          },
          x.name,
        ),
      ),
      ib('mas', 'Añadir pestaña', () => {
        act(() => {
          let n = sheet.tabs.length + 1;
          while (sheet.tabs.some((x) => x.name === 'Hoja ' + n)) n++;
          sheet.tabs.push(newTab(n));
        });
        ti = sheet.tabs.length - 1;
        a = [0, 0];
        b = [0, 0];
        build();
      }),
      total,
    );
  }
  const tabMenu = (el, i) =>
    menu(
      el,
      [
        {
          label: 'Cambiar nombre',
          icon: 'editar',
          run: async () => {
            const v = await ask('Pestaña', [
              { k: 'n', label: 'Nombre', value: sheet.tabs[i].name, required: true },
            ]);
            if (v) v.n = v.n.replaceAll("'", '’');
            if (v && !sheet.tabs.some((x, j) => j !== i && x.name.toLowerCase() === v.n.toLowerCase())) {
              act(() => {
                const old = sheet.tabs[i].name;
                sheet.tabs.forEach((t) => eachF(t, (f) => renameTab(f, old, v.n)));
                sheet.tabs[i].name = v.n;
              });
              build();
            }
          },
        },
        {
          label: 'Duplicar',
          icon: 'copiar',
          run: () => {
            act(() => {
              sheet.tabs.splice(i + 1, 0, {
                ...structuredClone(sheet.tabs[i]),
                name: sheet.tabs[i].name + ' 2',
              });
            });
            build();
          },
        },
        sheet.tabs.length > 1 && {
          label: 'Borrar',
          icon: 'basura',
          bad: true,
          run: () => {
            act(() => {
              sheet.tabs.splice(i, 1);
            });
            ti = 0;
            build();
          },
        },
      ].filter(Boolean),
    );
  function paint() {
    value = calc(sheet.tabs);
    const val = value(ti),
      t = tab();
    for (let r = 0; r < tds.length; r++)
      for (let c = 0; c < tds[r].length; c++) {
        const k = refName(r, c),
          x = t.cells[k],
          td = tds[r][c];
        if (!x) {
          if (td.textContent || td.style.cssText || td.className) {
            td.textContent = '';
            td.style.cssText = '';
            td.className = '';
          }
          continue;
        }
        const v = x.v === '' ? '' : val(k),
          s = String(show(v, x.f));
        if (td.textContent !== s) td.textContent = s;
        td.className = isErr(v) ? 'error' : '';
        td.style.cssText = `${x.b ? 'font-weight:700;' : ''}${x.i ? 'font-style:italic;' : ''}${/^#[0-9a-f]{6}$/i.test(x.c || '') ? `color:${x.c};` : ''}${/^#[0-9a-f]{6}$/i.test(x.bg || '') ? `background:${x.bg};${x.c ? '' : `color:${lum(x.bg) > 0.45 ? '#1a1a1a' : '#f4f1ea'};`}` : ''}text-align:${['left', 'center', 'right'].includes(x.al) ? x.al : typeof v === 'number' ? 'right' : 'left'}`;
      }
    mark();
  }
  const lum = (x) => {
    const n = parseInt(x.slice(1), 16);
    return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255;
  };
  const frame = h(
    'div.marco',
    h('i', {
      onpointerdown: (e) => {
        e.preventDefault();
        e.stopPropagation();
        drag = { fill: box() };
        wrap.setPointerCapture(e.pointerId);
      },
    }),
  );
  function mark(scroll) {
    const [r0, c0, r1, c1] = box(),
      A = tds[r0]?.[c0],
      B = tds[Math.min(r1, tds.length - 1)]?.[Math.min(c1, tds[0].length - 1)];
    if (!A || !B) return;
    if (!frame.isConnected || frame.parentElement !== wrap) wrap.append(frame);
    Object.assign(frame.style, {
      left: A.offsetLeft + 'px',
      top: A.offsetTop + 'px',
      width: B.offsetLeft + B.offsetWidth - A.offsetLeft + 'px',
      height: B.offsetTop + B.offsetHeight - A.offsetTop + 'px',
    });
    const k = refName(...a);
    at.textContent = a.join() === b.join() ? k : refName(r0, c0) + ':' + refName(r1, c1);
    if (!editing && document.activeElement !== bar) bar.value = cell(k)?.v ?? '';
    if (r0 !== r1 || c0 !== c1) {
      const n = [];
      each((x) => {
        const v = cell(x) && cell(x).v !== '' && value(ti)(x);
        if (typeof v === 'number') n.push(v);
      });
      const s = n.reduce((x, y) => x + y, 0);
      total.textContent = n.length > 1 ? `Suma ${num(s)}   Media ${num(s / n.length)}` : '';
    } else total.textContent = '';
    if (scroll) tds[b[0]][b[1]].scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  const move = (dr, dc, ext) => {
    const n = [clamp(b[0] + dr, 0, tds.length - 1), clamp(b[1] + dc, 0, tds[0].length - 1)];
    if (ext) b = n;
    else {
      if (a.join() !== b.join()) {
        n[0] = clamp(a[0] + dr, 0, tds.length - 1);
        n[1] = clamp(a[1] + dc, 0, tds[0].length - 1);
      }
      a = n;
      b = [...n];
    }
    mark(true);
  };
  function edit(first) {
    b = [...a];
    mark();
    const k = refName(...a),
      td = tds[a[0]][a[1]];
    const i = h('input.celda', {
      type: 'text',
      autocomplete: 'off',
      spellcheck: 'false',
      'aria-label': k,
      list: 'formulas',
      value: first ?? cell(k)?.v ?? '',
    });
    Object.assign(i.style, {
      left: td.offsetLeft + 'px',
      top: td.offsetTop + 'px',
      minWidth: td.offsetWidth + 'px',
      height: td.offsetHeight + 'px',
    });
    editing = { i, k };
    wrap.append(i);
    i.focus({ preventScroll: true });
    i.setSelectionRange(i.value.length, i.value.length);
    if (first?.endsWith('()')) i.setSelectionRange(first.length - 1, first.length - 1);
    const fit = () => {
      i.style.width = Math.max(td.offsetWidth, i.value.length * 10 + 24) + 'px';
      bar.value = i.value;
    };
    fit();
    i.oninput = fit;
    i.onkeydown = (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') {
        e.preventDefault();
        done(true);
        move(e.shiftKey ? -1 : 1, 0);
      } else if (e.key === 'Tab') {
        e.preventDefault();
        done(true);
        move(0, e.shiftKey ? -1 : 1);
      } else if (e.key === 'Escape') done(false);
    };
    i.onblur = () => done(true);
  }
  const fixF = (v) => {
    if (v[0] !== '=') return v;
    const o =
      (v.replace(/"[^"]*"/g, '').match(/\(/g) || []).length -
      (v.replace(/"[^"]*"/g, '').match(/\)/g) || []).length;
    return o > 0 ? v + ')'.repeat(o) : v;
  };
  const done = (ok) => {
    if (!editing) return;
    const { i, k } = editing;
    editing = null;
    i.onblur = null;
    i.remove();
    const v = fixF(i.value);
    if (ok && v !== String(cell(k)?.v ?? '')) {
      act(() => put(k, v));
      grow(k);
    }
    mark();
    wrap.focus({ preventScroll: true });
  };
  const grow = (k) => {
    const [r, c] = parseRef(k),
      [R, C] = size();
    R > tds.length || C > tds[0].length ? build() : paint();
  };
  bar.onkeydown = (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      const v = fixF(bar.value);
      act(() => put(refName(...a), v));
      paint();
      wrap.focus({ preventScroll: true });
      move(1, 0);
    }
    if (e.key === 'Escape') {
      bar.value = cell(refName(...a))?.v ?? '';
      wrap.focus();
      mark();
    }
  };
  bar.onblur = () => {
    const k = refName(...a);
    if (!editing && bar.value !== String(cell(k)?.v ?? '')) {
      act(() => put(k, fixF(bar.value)));
      paint();
    }
  };
  const spot = (e) => {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('td');
    if (!el || !wrap.contains(el)) return null;
    return [el.parentElement.rowIndex - 1, el.cellIndex - 1];
  };
  wrap.onpointerdown = (e) => {
    if (e.target.closest('input,button,.marco i')) return;
    const w = e.target.dataset.w;
    if (w != null) {
      e.preventDefault();
      drag = { w: +w, x: e.clientX, from: tab().cols[w] || 110 };
      wrap.setPointerCapture(e.pointerId);
      return;
    }
    if (document.activeElement === bar) bar.blur();
    done(true);
    wrap.focus({ preventScroll: true });
    if (e.target.dataset.c != null) {
      a = [0, +e.target.dataset.c];
      b = [tds.length - 1, a[1]];
      e.preventDefault();
      return mark();
    }
    if (e.target.dataset.r != null) {
      a = [+e.target.dataset.r, 0];
      b = [a[0], tds[0].length - 1];
      e.preventDefault();
      return mark();
    }
    const p = spot(e);
    if (!p) return;
    e.preventDefault();
    if (e.button === 2) {
      const [r0, c0, r1, c1] = box();
      if (p[0] >= r0 && p[0] <= r1 && p[1] >= c0 && p[1] <= c1) return;
    }
    if (e.shiftKey) b = p;
    else {
      a = p;
      b = [...p];
    }
    drag = { sel: true };
    mark();
    wrap.setPointerCapture(e.pointerId);
  };
  wrap.onpointermove = (e) => {
    if (!drag) return;
    if (drag.w != null) {
      tab().cols[drag.w] = clamp(drag.from + e.clientX - drag.x, 36, 800);
      const t = $('table', wrap);
      $$('col', t)[drag.w + 1].style.width = tab().cols[drag.w] + 'px';
      t.style.width = `calc(3.2em + ${tds[0].map((_, c) => tab().cols[c] || 110).reduce((x, y) => x + y, 0)}px)`;
      return mark();
    }
    const p = spot(e);
    if (!p) return;
    if (drag.fill) {
      const [r0, c0, r1, c1] = drag.fill,
        down = Math.max(p[0] - r1, r0 - p[0]) >= Math.max(p[1] - c1, c0 - p[1]);
      a = [r0, c0];
      b = down ? [Math.max(r1, p[0]), c1] : [r1, Math.max(c1, p[1])];
      drag.moved = true;
    } else b = p;
    mark();
  };
  wrap.onpointerup = () => {
    const d = drag;
    drag = null;
    if (d?.w != null) store();
    if (d?.fill && d.moved) fill(d.fill);
  };
  wrap.ondblclick = (e) => {
    if (e.target.dataset.w != null) {
      const c = +e.target.dataset.w;
      act(() => {
        tab().cols[c] = clamp(Math.max(...tds.map((r) => r[c].textContent.length)) * 9.5 + 24, 50, 500);
      });
      build();
    } else if (spot(e)) edit();
  };
  wrap.oncontextmenu = (e) => {
    if (spot(e) || e.target.closest('th')) {
      e.preventDefault();
      rc({ x: e.clientX, y: e.clientY });
    }
  };
  function fill([r0, c0, r1, c1]) {
    // sigue series de números; el resto se repite y las fórmulas se desplazan
    const [, , R1, C1] = box();
    if (R1 === r1 && C1 === c1) return;
    act(() => {
      const down = R1 > r1,
        n = down ? r1 - r0 + 1 : c1 - c0 + 1;
      for (let o = down ? c0 : r0; o <= (down ? c1 : r1); o++) {
        const src = Array.from({ length: n }, (_, i) => cell(down ? refName(r0 + i, o) : refName(o, c0 + i))),
          ns = src.map((c) => (c && String(c.v)[0] !== '=' ? toNum(c.v) : null)),
          step = n > 1 && ns.every((x) => x != null) ? (ns[n - 1] - ns[0]) / (n - 1) : null;
        for (let i = n; i < (down ? R1 - r0 : C1 - c0) + 1; i++) {
          const s = src[i % n],
            k = down ? refName(r0 + i, o) : refName(o, c0 + i);
          if (!s) {
            delete tab().cells[k];
            continue;
          }
          const m = String(s.v).match(/^(.*?)(\d+)$/),
            d = i - (i % n);
          tab().cells[k] = {
            ...s,
            v:
              String(s.v)[0] === '='
                ? shift(s.v, down ? d : 0, down ? 0 : d)
                : step != null
                  ? String(+(ns[0] + step * i).toFixed(10)).replace('.', ',')
                  : n === 1 && ns[0] == null && !/\dd\d+$/i.test(s.v) && m?.[1].trim()
                    ? m[1] + (+m[2] + i)
                    : s.v,
          };
        }
      }
      paint();
    });
  }
  const text = () => {
    const [r0, c0, r1, c1] = box(),
      val = value(ti),
      q = (s) => (/[\t\n"]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s);
    return Array.from({ length: r1 - r0 + 1 }, (_, r) =>
      Array.from({ length: c1 - c0 + 1 }, (_, c) => {
        const k = refName(r0 + r, c0 + c);
        return q(String(cell(k) ? show(val(k), cell(k).f) : ''));
      }).join('\t'),
    ).join('\n');
  };
  const copy = (e, cut) => {
    if (editing || !wrap.contains(document.activeElement)) return;
    e.preventDefault();
    const [r0, c0] = box(),
      t = text(),
      cs = [];
    each((k, r, c) => cs.push([r - r0, c - c0, cell(k) && structuredClone(cell(k))]));
    e.clipboardData.setData('text/plain', t);
    clip = { t, cs, r0, c0, cut };
    if (cut)
      act(() => {
        each((k) => delete tab().cells[k]);
        paint();
      });
  };
  const paste = (e) => {
    if (editing || !wrap.contains(document.activeElement)) return;
    e.preventDefault();
    const t = e.clipboardData.getData('text/plain').replace(/\r/g, ''),
      [r0, c0, r1, c1] = box();
    act(() => {
      let H = 1,
        W = 1;
      if (clip && clip.t === t) {
        H = Math.max(...clip.cs.map((x) => x[0])) + 1;
        W = Math.max(...clip.cs.map((x) => x[1])) + 1;
        const RR = Math.max(1, Math.floor((r1 - r0 + 1) / H)),
          CC = Math.max(1, Math.floor((c1 - c0 + 1) / W));
        for (let y = 0; y < RR; y++)
          for (let x = 0; x < CC; x++)
            for (const [r, c, v] of clip.cs) {
              const R = r0 + y * H + r,
                C = c0 + x * W + c;
              if (R > 1999 || C > 77) continue;
              if (v)
                tab().cells[refName(R, C)] = {
                  ...v,
                  v: String(v.v)[0] === '=' && !clip.cut ? shift(v.v, R - clip.r0 - r, C - clip.c0 - c) : v.v,
                };
              else delete tab().cells[refName(R, C)];
            }
        H *= RR;
        W *= CC;
      } else {
        const rows = parseSep(t, '\t');
        if (rows.length === 1 && rows[0].length === 1) each((k) => put(k, rows[0][0]));
        else {
          H = rows.length;
          W = Math.max(...rows.map((x) => x.length));
          rows.forEach((w, r) =>
            w.forEach((v, c) => {
              if (r0 + r < 2000 && c0 + c < 78) put(refName(r0 + r, c0 + c), v);
            }),
          );
        }
      }
      a = [r0, c0];
      b = [Math.max(r1, Math.min(1999, r0 + H - 1)), Math.max(c1, Math.min(77, c0 + W - 1))];
      build();
    });
  };
  const onCopy = (e) => copy(e, false),
    onCut = (e) => copy(e, true);
  document.addEventListener('copy', onCopy);
  document.addEventListener('cut', onCut);
  document.addEventListener('paste', paste);
  wrap.onkeydown = (e) => {
    if (editing || e.target !== wrap) return;
    const c = e.ctrlKey || e.metaKey,
      k = e.key;
    const jump = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
      PageDown: [20, 0],
      PageUp: [-20, 0],
    }[k];
    if (jump) {
      e.preventDefault();
      let [dr, dc] = jump;
      if (c) {
        const p = [...b],
          ok = () => p[0] + dr >= 0 && p[1] + dc >= 0 && p[0] + dr < tds.length && p[1] + dc < tds[0].length,
          full = (q) => tds[q[0]][q[1]].textContent !== '';
        const s = ok() && full(p) && full([p[0] + dr, p[1] + dc]);
        while (ok()) {
          if (s && !full([p[0] + dr, p[1] + dc])) break;
          p[0] += dr;
          p[1] += dc;
          if (!s && full(p)) break;
        }
        dr = p[0] - b[0];
        dc = p[1] - b[1];
      }
      return move(dr, dc, e.shiftKey);
    }
    if (k === 'Enter') {
      e.preventDefault();
      return move(e.shiftKey ? -1 : 1, 0);
    }
    if (k === 'Tab') {
      e.preventDefault();
      return move(0, e.shiftKey ? -1 : 1);
    }
    if (k === 'Home') {
      e.preventDefault();
      b = [c ? 0 : b[0], 0];
      if (!e.shiftKey) a = [...b];
      return mark(true);
    }
    if (k === 'F2') {
      e.preventDefault();
      return edit();
    }
    if (k === 'Delete' || k === 'Backspace') {
      e.preventDefault();
      return act(() => {
        each((x) => cell(x) && put(x, ''));
        paint();
      });
    }
    if (c) {
      const f = {
        z: () => time(e.shiftKey ? redo : undo, e.shiftKey ? undo : redo),
        y: () => time(redo, undo),
        b: () => flip('b'),
        i: () => flip('i'),
        a: () => {
          a = [0, 0];
          b = [tds.length - 1, tds[0].length - 1];
          mark();
        },
      }[k.toLowerCase()];
      if (f) {
        e.preventDefault();
        f();
      }
      return;
    }
    if (k === 'Dead') return edit(''); // tilde: la letra llega después, ya dentro de la celda
    if (k.length === 1 && !e.altKey) {
      e.preventDefault();
      edit(k);
    }
  };
  const el = h('div.calculo', tools, h('div.par.linea-f', at, bar), wrap, tabsBox, hint);
  queueMicrotask(build);
  const ro = new ResizeObserver(() => tds.length && mark());
  ro.observe(wrap);
  return {
    el,
    focus: () => wrap.focus({ preventScroll: true }),
    csv: () => {
      const [R, C] = [
          Math.max(0, ...Object.keys(tab().cells).map((k) => parseRef(k)[0])) + 1,
          Math.max(0, ...Object.keys(tab().cells).map((k) => parseRef(k)[1])) + 1,
        ],
        val = value(ti);
      return Array.from({ length: R }, (_, r) =>
        Array.from({ length: C }, (_, c) => {
          const k = refName(r, c),
            s = String(cell(k) ? show(val(k), cell(k).f) : '');
          return /[;"\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
        }).join(';'),
      ).join('\n');
    },
    destroy: () => {
      ro.disconnect();
      document.removeEventListener('copy', onCopy);
      document.removeEventListener('cut', onCut);
      document.removeEventListener('paste', paste);
    },
  };
}
