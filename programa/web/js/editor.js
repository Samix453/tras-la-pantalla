// Editor de texto con enlaces [[ ]] entre elementos.
// execCommand está marcado como antiguo, pero todos los navegadores lo mantienen y evita cargar una librería.
import {
  openWeb,
  S,
  h,
  ib,
  btn,
  icon,
  $,
  $$,
  menu,
  clean,
  upload,
  pickFile,
  oops,
  search,
  everything,
  kindOf,
  deref,
  hrefOf,
  add,
  debounce,
  ask,
  dialog,
  select,
  norm,
  esc,
  save,
} from './nucleo.js';
import { throwDice } from './dados.js';

const run = (c, v) => document.execCommand(c, false, v);
const COLORS = [
  ['Rojo', '#d9604f'],
  ['Naranja', '#d98a3d'],
  ['Oro', '#c9a63f'],
  ['Verde', '#5fa36a'],
  ['Azul', '#5b93c9'],
  ['Morado', '#a07cc5'],
  ['Gris', '#8b8f94'],
];
const FONTS = [
  ['', 'Letra'],
  ['Alegreya Sans', 'Alegreya Sans'],
  ['Alegreya', 'Alegreya'],
  ['Grenze Gotisch', 'Grenze'],
  ['Almendra', 'Almendra'],
  ['Pirata One', 'Pirata'],
  ['IM Fell English', 'Fell'],
  ['Atkinson Hyperlegible', 'Atkinson'],
  ['Courier New', 'Máquina'],
];
const BLOCKS = [
  ['p', 'Texto'],
  ['h1', 'Título 1'],
  ['h2', 'Título 2'],
  ['h3', 'Título 3'],
  ['h4', 'Título 4'],
  ['pre', 'Código'],
];

export function richEditor(html, onchange, { small = false, ph = '', tools = [] } = {}) {
  const ed = h('div.texto', {
    contenteditable: 'true',
    role: 'textbox',
    'aria-multiline': 'true',
    'aria-label': ph || 'Texto',
    'data-ph': ph,
    spellcheck: 'true',
    lang: 'es',
  });
  ed.innerHTML = clean(html) || '<p><br></p>';
  ed.addEventListener('focus', () => run('defaultParagraphSeparator', 'p'));
  $$('a.wl', ed).forEach((a) => {
    const t = deref(a.dataset.ref);
    if (t) a.textContent = t.name;
    else a.classList.add('roto');
    a.contentEditable = 'false';
  });
  const put = debounce(() => onchange(blankish() ? '' : clean(ed.innerHTML)), 200);
  const blankish = () => !ed.textContent.trim() && !$('img,table,hr,input', ed);
  const mark = () => ed.classList.toggle('blanco', blankish() && !$('ul,ol,blockquote,details', ed));
  // Historial propio: el del navegador se rompe (y pierde texto) en cuanto algo retoca el documento
  const past = [],
    next = [];
  let shot = { h: ed.innerHTML, c: 0 },
    at = 0;
  const caret = () => {
    const s = sel();
    if (!s) return shot.c;
    const r = document.createRange();
    r.setStart(ed, 0);
    r.setEnd(s.focusNode, s.focusOffset);
    return r.toString().length;
  };
  const place = (c) => {
    const w = document.createTreeWalker(ed, 4),
      r = document.createRange();
    let n;
    r.selectNodeContents(ed);
    r.collapse(false);
    while ((n = w.nextNode())) {
      if (c <= n.length) {
        r.setStart(n, c);
        r.collapse(true);
        break;
      }
      c -= n.length;
    }
    range = r;
    back();
  };
  const changed = () => {
    mark();
    put();
    const h = ed.innerHTML;
    if (h === shot.h) return;
    if (Date.now() - at > 1500) {
      past.push(shot);
      if (past.length > 200) past.shift();
      at = Date.now();
    }
    shot = { h, c: caret() };
    next.length = 0;
  };
  const time = (from, to) => {
    if (!from.length) return;
    to.push(shot);
    shot = from.pop();
    ed.innerHTML = shot.h;
    at = 0;
    place(shot.c);
    mark();
    put();
    sync();
  };
  const wrap = h('div.editor', { class: small ? 'corto' : '' });
  let range = null,
    pop = null;

  const sel = () => {
    const s = getSelection();
    return s.rangeCount && ed.contains(s.anchorNode) ? s : null;
  };
  const keep = () => {
    const s = sel();
    if (s) range = s.getRangeAt(0).cloneRange();
  };
  const back = () => {
    ed.focus({ preventScroll: true });
    if (range) {
      const s = getSelection();
      s.removeAllRanges();
      s.addRange(range);
    }
  };
  const cmd = (c, v) => {
    back();
    run('styleWithCSS', true);
    at = 0;
    run(c, v);
    lift();
    changed();
    at = 0;
    keep();
    sync();
  };
  // Chrome mete listas y citas dentro del párrafo; al volver a abrir quedarían huecos
  const lift = () => {
    const bad = $$('p > ul, p > ol, p > blockquote, p > table, p > details, p > hr', ed);
    if (!bad.length) return;
    const s = getSelection(),
      n = s.anchorNode,
      o = s.anchorOffset;
    for (const x of bad) {
      const p = x.parentElement;
      p.before(x);
      if (!p.textContent && !$('img,br', p)) p.remove();
    }
    if (n?.isConnected && ed.contains(n)) {
      s.collapse(n, Math.min(o, n.length ?? n.childNodes.length));
      keep();
    }
  };
  const HERE = '\u2063'; // marca donde queda el cursor; clean() la quita
  const insert = (x) => {
    cmd('insertHTML', x);
    if (!x.includes(HERE)) return;
    const w = document.createTreeWalker(ed, 4);
    while (w.nextNode()) {
      const i = w.currentNode.data.indexOf(HERE);
      if (i >= 0) {
        range = document.createRange();
        range.setStart(w.currentNode, i);
        range.setEnd(w.currentNode, i + 1);
        return back();
      }
    }
  };
  const up = (q) => {
    let n = sel()?.anchorNode;
    n = n?.nodeType === 3 ? n.parentElement : n;
    const r = n?.closest?.(q);
    return r && ed.contains(r) && r !== ed ? r : null;
  };

  // barra
  const B = (ic, label, fn, on) => {
    const b = h(
      'button.ib',
      {
        type: 'button',
        title: label,
        'aria-label': label,
        onmousedown: (e) => e.preventDefault(),
        onclick: fn,
      },
      typeof ic === 'string' && ic.length <= 2 ? h('b', ic) : typeof ic === 'string' ? icon(ic) : ic,
    );
    b.on = on;
    return b;
  };
  const st = (c) => () => {
    try {
      return document.queryCommandState(c);
    } catch {
      return false;
    }
  };
  const letter = (t, css) => h('b', { style: css }, t);
  const line = (d) => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('class', 'ico');
    s.innerHTML = `<path d="${d}"/>`;
    return s;
  };
  const format = (tag) => {
    cmd('formatBlock', '<' + tag + '>');
  };
  const block = select(BLOCKS, 'p', (v) => format(v), { 'aria-label': 'Estilo de párrafo' });
  const font = select(
    FONTS,
    '',
    (v) => {
      v && cmd('fontName', v);
      font.value = '';
    },
    { 'aria-label': 'Letra' },
  );
  const size = select(
    [
      ['', 'Tamaño'],
      ['0.85em', 'Pequeño'],
      ['1em', 'Normal'],
      ['1.25em', 'Grande'],
      ['1.6em', 'Mayor'],
      ['2.2em', 'Enorme'],
    ],
    '',
    (v) => {
      if (!v) return;
      back();
      at = 0;
      run('styleWithCSS', false);
      run('fontSize', '7');
      $$('font[size="7"]', ed).forEach((f) => {
        const s = h('span', { style: { fontSize: v } });
        s.append(...f.childNodes);
        f.replaceWith(s);
      });
      size.value = '';
      changed();
    },
    { 'aria-label': 'Tamaño' },
  );
  const color = (c, label, ic) =>
    B(ic, label, (e) => {
      keep();
      menu(e.currentTarget, [
        h(
          'div.colores',
          COLORS.map(([n, x]) =>
            h('button', {
              type: 'button',
              'data-cierra': '',
              'aria-label': n,
              title: n,
              style: { background: x },
              onclick: () => {
                cmd(c, c === 'foreColor' ? x : x + '55');
              },
            }),
          ),
          h('input', {
            type: 'color',
            'aria-label': 'Otro color',
            onchange: (ev) => cmd(c, ev.target.value),
          }),
        ),
        { label: 'Quitar', icon: 'x', run: () => cmd(c, c === 'foreColor' ? 'inherit' : 'transparent') },
      ]);
    });
  const inserts = () => [
    {
      label: 'Leer en voz alta',
      icon: 'mesa',
      run: () =>
        insert(
          '<blockquote class="leer"><p>' +
            (sel()?.toString() ? esc(sel().toString()) : HERE) +
            '</p></blockquote><p><br></p>',
        ),
    },
    {
      label: 'Secreto plegado',
      icon: 'ojono',
      run: () =>
        insert(`<details class="secreto" open><summary>Secreto</summary><p>${HERE}</p></details><p><br></p>`),
    },
    { label: 'Lista de tareas', icon: 'ok', run: task },
    { label: 'Tabla', icon: 'hojas', run: table },
    { label: 'Imagen', icon: 'imagen', run: image },
    { label: 'Línea', icon: 'menos', run: () => insert('<hr><p><br></p>') },
    { label: 'Salto de página', icon: 'documentos', run: () => insert('<hr class="salto"><p><br></p>') },
  ];
  const task = () =>
    insert(
      '<ul class="tareas"><li><input type="checkbox" contenteditable="false">&nbsp;' + HERE + '</li></ul>',
    );
  const image = async () => {
    keep();
    try {
      const f = await pickFile('image/*');
      if (f) insert(`<img src="${await upload(f, 2000)}" alt="">`);
    } catch (e) {
      oops(e);
    }
  };
  const table = async () => {
    keep();
    const v = await ask(
      'Tabla',
      [
        { k: 'c', label: 'Columnas', type: 'number', min: 1, max: 12, value: 3 },
        { k: 'r', label: 'Filas', type: 'number', min: 1, max: 60, value: 3 },
      ],
      'Insertar',
    );
    if (v)
      insert(
        '<table><tbody>' +
          ('<tr>' + '<td><br></td>'.repeat(v.c || 1) + '</tr>').repeat(v.r || 1) +
          '</tbody></table><p><br></p>',
      );
  };
  const link = async () => {
    keep();
    const a = up('a:not(.wl)');
    const v = await ask(
      'Enlace',
      [{ k: 'u', label: 'Dirección', value: a?.href || '', ph: 'https://' }],
      'Enlazar',
    );
    if (!v) return;
    if (a) {
      const r = document.createRange();
      r.selectNodeContents(a);
      range = r;
    }
    if (!v.u) return cmd('unlink');
    const u = /^(https?:|mailto:)/i.test(v.u) ? v.u : 'https://' + v.u;
    back();
    sel()?.isCollapsed ? insert(`<a href="${esc(u)}">${esc(v.u)}</a>`) : cmd('createLink', u);
  };
  const tableMenu = (e) => {
    const td = up('td,th'),
      tr = td?.parentElement,
      tb = td?.closest('table');
    if (!td) return;
    const i = td.cellIndex,
      cell = () => {
        const c = h('td');
        c.innerHTML = '<br>';
        return c;
      },
      fin = (f) => () => {
        at = 0;
        f();
        changed();
      };
    menu(e.currentTarget, [
      { label: 'Fila debajo', icon: 'mas', run: fin(() => tr.after(h('tr', [...tr.cells].map(cell)))) },
      {
        label: 'Columna a la derecha',
        icon: 'mas',
        run: fin(() =>
          [...tb.rows].forEach((r) => (r.cells[i] ? r.cells[i].after(cell()) : r.append(cell()))),
        ),
      },
      null,
      {
        label: 'Primera fila como cabecera',
        run: fin(() =>
          [...tb.rows[0].cells].forEach((c) => {
            const n = document.createElement(c.tagName === 'TH' ? 'td' : 'th');
            n.innerHTML = c.innerHTML;
            c.replaceWith(n);
          }),
        ),
      },
      null,
      {
        label: 'Quitar fila',
        icon: 'basura',
        run: fin(() => (tb.rows.length > 1 ? tr.remove() : tb.remove())),
      },
      {
        label: 'Quitar columna',
        icon: 'basura',
        run: fin(() =>
          tr.cells.length > 1 ? [...tb.rows].forEach((r) => r.cells[i]?.remove()) : tb.remove(),
        ),
      },
      { label: 'Quitar tabla', icon: 'basura', bad: true, run: fin(() => tb.remove()) },
    ]);
  };
  const tableBtn = B('hojas', 'Tabla', tableMenu);
  tableBtn.hidden = true;
  const align = (c, t, d) => B(line(d), t, () => cmd(c), st(c));
  const core = [
    B('B', 'Negrita', () => cmd('bold'), st('bold')),
    B(letter('I', { fontStyle: 'italic' }), 'Cursiva', () => cmd('italic'), st('italic')),
    B(letter('U', { textDecoration: 'underline' }), 'Subrayado', () => cmd('underline'), st('underline')),
    B(
      letter('S', { textDecoration: 'line-through' }),
      'Tachado',
      () => cmd('strikeThrough'),
      st('strikeThrough'),
    ),
  ];
  const lists = [
    B(
      line('M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01'),
      'Lista',
      () => cmd('insertUnorderedList'),
      st('insertUnorderedList'),
    ),
    B(
      line('M10 6h11M10 12h11M10 18h11M4 4v4M3 8h2M3 11h2.500L3 14.500h2.500M3 17h2.500v4H3'),
      'Lista numerada',
      () => cmd('insertOrderedList'),
      st('insertOrderedList'),
    ),
  ];
  const wiki = B('[[', 'Enlazar con algo de la campaña', async () => {
    keep();
    back();
    run('insertText', '[[');
    suggest();
  });
  const bar = h(
    'div.barra',
    { role: 'toolbar', 'aria-label': 'Formato' },
    small
      ? [
          core.slice(0, 2),
          lists[0],
          wiki,
          B('mas', 'Insertar', (e) => {
            keep();
            menu(e.currentTarget, inserts());
          }),
        ]
      : [
          h(
            'div',
            B('deshacer', 'Deshacer', () => time(past, next)),
            B('rehacer', 'Rehacer', () => time(next, past)),
          ),
          h('div', block, font, size),
          h(
            'div',
            core,
            color('foreColor', 'Color', letter('A', { borderBottom: '3px solid var(--mal)' })),
            color('hiliteColor', 'Resaltar', 'pincel'),
          ),
          h(
            'div',
            lists,
            B(line('M11 6h10M11 12h10M11 18h10M3 9l4 3-4 3z'), 'Más sangría', () => cmd('indent')),
            B(line('M11 6h10M11 12h10M11 18h10M7 9l-4 3 4 3z'), 'Menos sangría', () => cmd('outdent')),
          ),
          h(
            'div',
            align('justifyLeft', 'A la izquierda', 'M3 6h18M3 12h11M3 18h15'),
            align('justifyCenter', 'Centrar', 'M3 6h18M7 12h10M5 18h14'),
            align('justifyRight', 'A la derecha', 'M3 6h18M10 12h11M6 18h15'),
            align('justifyFull', 'Justificar', 'M3 6h18M3 12h18M3 18h18'),
          ),
          h(
            'div',
            wiki,
            B('enlace', 'Enlace web', link),
            B('mas', 'Insertar', (e) => {
              keep();
              menu(e.currentTarget, inserts());
            }),
            tableBtn,
            B('borrar', 'Quitar formato', () => {
              cmd('removeFormat');
              format('p');
            }),
          ),
          h(
            'div',
            B('buscar', 'Buscar y reemplazar', () => find()),
            B(line('M4 6h16M8 12h12M12 18h8'), 'Índice', (e) => {
              const hs = $$('h1,h2,h3', ed).filter((x) => x.textContent.trim());
              hs.length &&
                menu(
                  e.currentTarget,
                  hs.map((x) => ({
                    label: ' '.repeat((x.tagName[1] - 1) * 3) + x.textContent,
                    run: () => x.scrollIntoView({ behavior: 'smooth', block: 'start' }),
                  })),
                );
            }),
            B('ampliar', 'Pantalla completa', () => {
              wrap.classList.toggle('total');
            }),
            tools,
          ),
        ],
  );
  function sync() {
    if (!sel()) return;
    $$('.ib', bar).forEach((b) => b.on && b.setAttribute('aria-pressed', String(b.on())));
    block.value = (up('h1,h2,h3,h4,pre')?.tagName || 'p').toLowerCase();
    tableBtn.hidden = !up('td,th');
  }
  const onsel = () => {
    if (!ed.isConnected) return document.removeEventListener('selectionchange', onsel);
    if (sel()) {
      keep();
      sync();
    }
  };
  document.addEventListener('selectionchange', onsel);

  // [[ y /
  const closePop = () => {
    pop?.remove();
    pop = null;
  };
  function suggest() {
    const s = sel();
    if (!s?.isCollapsed || s.anchorNode.nodeType !== 3) return closePop();
    const before = s.anchorNode.data.slice(0, s.anchorOffset),
      m = before.match(/\[\[([^\[\]]{0,40})$/),
      sl = !m && before.match(/(?:^|\s)\/([\wáéíóúñ ]{0,20})$/i);
    if (!m && !sl) return closePop();
    const q = (m || sl)[1],
      cut = q.length + (m ? 2 : 1);
    const eat = () => {
      const r = document.createRange();
      r.setStart(s.anchorNode, s.anchorOffset - cut);
      r.setEnd(s.anchorNode, s.anchorOffset);
      range = r;
    };
    let opts;
    if (m) {
      const put1 = (ref, name) => {
        eat();
        back();
        insert(`<a class="wl" data-ref="${ref}">${esc(name)}</a>&nbsp;`);
        $$('a.wl', ed).forEach((a) => {
          a.contentEditable = 'false';
        });
      };
      opts = search(q, everything(!!q.trim()), 7).map((r) => [
        r.name,
        kindOf(r.ref),
        () => put1(r.ref, r.name),
      ]);
      if (q.trim() && !opts.some((o) => norm(o[0]) === norm(q.trim())))
        opts.push([
          `Crear «${q.trim()}»`,
          '',
          () => {
            const x = add('lore', { type: 'PNJ', name: q.trim() });
            put1('lore:' + x.id, x.name);
          },
        ]);
    } else
      opts = [
        ...BLOCKS.slice(1, 5).map(([t, n]) => [
          n,
          '',
          () => {
            eat();
            back();
            run('delete');
            format(t);
          },
        ]),
        ...inserts().map((i) => [
          i.label,
          '',
          () => {
            eat();
            back();
            run('delete');
            keep();
            i.run();
          },
        ]),
      ].filter((o) => norm(o[0]).includes(norm(q)));
    if (!opts.length) return closePop();
    const r = s.getRangeAt(0).getBoundingClientRect(),
      host = ed.closest('dialog') || document.body;
    closePop();
    pop = h(
      'div.menu.sugerir',
      opts.map(([n, k, f], i) =>
        h(
          'button',
          {
            type: 'button',
            class: i ? '' : 'on',
            onmousedown: (e) => {
              e.preventDefault();
              closePop();
              f();
            },
          },
          n,
          k && h('small', k),
        ),
      ),
    );
    pop.pick = () => {
      const f = opts[$$('button', pop).findIndex((b) => b.classList.contains('on'))][2];
      closePop();
      f();
    };
    host.append(pop);
    const b = pop.getBoundingClientRect();
    pop.style.left = Math.min(r.left, innerWidth - b.width - 8) + 'px';
    pop.style.top = (r.bottom + b.height + 8 > innerHeight ? r.top - b.height - 6 : r.bottom + 6) + 'px';
  }

  ed.addEventListener('input', (e) => {
    changed();
    if (e.inputType !== 'deleteContentBackward' || pop) suggest();
    if (e.data === ' ') shortcuts();
  });
  function shortcuts() {
    // «# », «- », «1. », «> », «[] » al empezar la línea
    const s = sel(),
      n = s?.anchorNode;
    if (!s?.isCollapsed || n?.nodeType !== 3 || up('li,td,th,pre')) return;
    const m = n.data
      .slice(0, s.anchorOffset)
      .replace(/\u00a0/g, ' ')
      .match(/^(#{1,4}|-|\*|1\.|>|\[\]) $/);
    if (!m || n.previousSibling) return;
    const r = document.createRange();
    r.setStart(n, 0);
    r.setEnd(n, s.anchorOffset);
    s.removeAllRanges();
    s.addRange(r);
    run('delete');
    keep();
    const k = m[1];
    k[0] === '#'
      ? format('h' + k.length)
      : k === '1.'
        ? cmd('insertOrderedList')
        : k === '>'
          ? inserts()[0].run()
          : k === '[]'
            ? task()
            : cmd('insertUnorderedList');
  }
  ed.addEventListener('beforeinput', (e) => {
    if (/^history/.test(e.inputType)) {
      e.preventDefault();
      e.inputType === 'historyUndo' ? time(past, next) : time(next, past);
    }
  });
  ed.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && /^[zy]$/i.test(e.key)) {
      e.preventDefault();
      e.stopPropagation();
      return e.key.toLowerCase() === 'y' || e.shiftKey ? time(next, past) : time(past, next);
    }
    if (pop) {
      const bs = $$('button', pop),
        i = bs.findIndex((b) => b.classList.contains('on'));
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        bs[i].classList.remove('on');
        bs[(i + (e.key === 'ArrowDown' ? 1 : bs.length - 1)) % bs.length].classList.add('on');
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        pop.pick();
        return;
      }
      if (e.key === 'Escape') {
        e.stopPropagation();
        closePop();
        return;
      }
    }
    if (e.key === 'Tab') {
      const td = up('td,th');
      e.preventDefault();
      if (td) {
        const all = $$('td,th', td.closest('table')),
          n = all[all.indexOf(td) + (e.shiftKey ? -1 : 1)];
        if (n) {
          const r = document.createRange();
          r.selectNodeContents(n);
          const s = getSelection();
          s.removeAllRanges();
          s.addRange(r);
        }
      } else cmd(e.shiftKey ? 'outdent' : up('li') ? 'indent' : 'insertText', '\u2003');
    }
    if (e.key === 'Escape' && wrap.classList.contains('total')) wrap.classList.remove('total');
    if ((e.ctrlKey || e.metaKey) && !small && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      find();
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      const li = up('.tareas li');
      if (li) {
        e.preventDefault();
        if (!li.textContent.trim()) {
          const p = h('p');
          p.innerHTML = '<br>';
          li.closest('ul').after(p);
          li.remove();
          range = document.createRange();
          range.setStart(p, 0);
          back();
        } else {
          const n = h('li', h('input', { type: 'checkbox', contenteditable: 'false' }), '\u00a0');
          li.after(n);
          range = document.createRange();
          range.setStart(n.lastChild, 1);
          back();
        }
        changed();
      } else if (up('summary')) {
        e.preventDefault();
        const p = up('summary').nextElementSibling;
        if (p) {
          range = document.createRange();
          range.setStart(p, 0);
          back();
        }
      } else if (up('blockquote') && !up('p,li')?.textContent.trim()) {
        e.preventDefault();
        const q = up('blockquote'),
          old = up('p'),
          p = h('p');
        p.innerHTML = '<br>';
        q.after(p);
        if (old && q.childElementCount > 1) old.remove();
        range = document.createRange();
        range.setStart(p, 0);
        back();
        changed();
      }
    }
  });
  ed.addEventListener('blur', () => setTimeout(closePop, 150));
  ed.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (a?.classList.contains('wl')) {
      e.preventDefault();
      if (deref(a.dataset.ref)) {
        onchange(clean(ed.innerHTML));
        wrap.classList.remove('total');
        location.hash = hrefOf(a.dataset.ref);
      }
      return;
    }
    if (a && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      openWeb(a.href);
    }
    if (e.target.matches('input[type=checkbox]')) {
      const c = e.target;
      setTimeout(() => {
        c.toggleAttribute('checked', c.checked);
        changed();
      });
    }
    if (e.target.matches('img'))
      menu(e.target, [
        ...[
          ['25%', 'Pequeña'],
          ['50%', 'Media'],
          ['100%', 'Entera'],
        ].map(([w, t]) => ({
          label: t,
          run: () => {
            e.target.style.width = w;
            changed();
          },
        })),
        null,
        {
          label: 'Texto a la derecha',
          run: () => {
            e.target.style.float = 'left';
            changed();
          },
        },
        {
          label: 'Texto a la izquierda',
          run: () => {
            e.target.style.float = 'right';
            changed();
          },
        },
        {
          label: 'Sola en su línea',
          run: () => {
            e.target.style.float = '';
            changed();
          },
        },
        null,
        {
          label: 'Quitar',
          icon: 'basura',
          bad: true,
          run: () => {
            e.target.remove();
            changed();
          },
        },
      ]);
  });
  ed.addEventListener('dblclick', () => {
    const t = getSelection().toString().trim();
    const n = getSelection().anchorNode?.data || '';
    const m = n.match(/\d+d\d+(?:\s*[+-]\s*\d+)?/g)?.find((x) => t && x.includes(t));
    if (m) throwDice(m);
  });
  const files = async (fs, e) => {
    const im = [...fs].filter((f) => f.type.startsWith('image/'));
    if (!im.length) return false;
    e.preventDefault();
    keep();
    for (const f of im)
      try {
        insert(`<img src="${await upload(f, 2000)}" alt="">`);
      } catch (x) {
        oops(x);
      }
    return true;
  };
  ed.addEventListener('paste', async (e) => {
    const d = e.clipboardData,
      x = d.getData('text/html');
    if (!x && d.files.length) return files(d.files, e);
    e.preventDefault();
    keep();
    if (!x) return cmd('insertText', d.getData('text/plain'));
    // fuera colores y fondos de otras webs: aquí el tema es oscuro
    const t = h('div');
    t.innerHTML = clean(x);
    $$('[style]', t).forEach((n) => {
      for (const p of ['color', 'background-color', 'font-family', 'font-size', 'width'])
        n.style.removeProperty(p);
      if (!n.getAttribute('style')) n.removeAttribute('style');
    });
    insert(t.innerHTML);
  });
  ed.addEventListener('drop', (e) => e.dataTransfer.files.length && files(e.dataTransfer.files, e));

  // buscar y reemplazar
  let fbox = null;
  function find() {
    if (fbox) {
      fbox.remove();
      fbox = null;
      CSS.highlights?.delete('busca');
      return;
    }
    let hits = [],
      i = -1;
    const scan = () => {
      hits = [];
      const q = norm(a.value);
      if (q) {
        const w = document.createTreeWalker(ed, 4);
        while (w.nextNode()) {
          const t = [...w.currentNode.data].map((c) => norm(c) || c).join('');
          if (t.length !== w.currentNode.data.length) continue;
          for (let p = t.indexOf(q); p >= 0; p = t.indexOf(q, p + q.length)) {
            const r = new Range();
            r.setStart(w.currentNode, p);
            r.setEnd(w.currentNode, p + q.length);
            hits.push(r);
          }
        }
      }
      if (window.Highlight) CSS.highlights.set('busca', new Highlight(...hits));
      n.textContent = q ? `${hits.length ? clampI() + 1 : 0} de ${hits.length}` : '';
    };
    const clampI = () => (i = hits.length ? ((i < 0 ? 0 : i) + hits.length) % hits.length : -1);
    const step = (d) => {
      i += d;
      scan();
      hits[i]?.startContainer.parentElement.scrollIntoView({ block: 'center' });
    };
    const rep = (all) => {
      // los vínculos llevan el nombre de su ficha
      scan();
      const ok = (r) => !r.startContainer.parentElement.closest('a.wl'),
        l = all
          ? hits.filter(ok).reverse()
          : [hits.slice(Math.max(0, clampI())).find(ok) || hits.find(ok)].filter(Boolean);
      const s = getSelection();
      ed.focus({ preventScroll: true });
      at = 0;
      for (const r of l) {
        s.removeAllRanges();
        s.addRange(r);
        b.value ? run('insertText', b.value) : run('delete');
      }
      if (l.length) changed();
      at = 0;
      scan();
    };
    const a = h('input', {
      type: 'search',
      'aria-label': 'Buscar',
      placeholder: 'Buscar',
      oninput: () => {
        i = -1;
        scan();
      },
      onkeydown: (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          step(e.shiftKey ? -1 : 1);
        }
        if (e.key === 'Escape') find();
      },
    });
    const b = h('input', { type: 'text', 'aria-label': 'Reemplazar por', placeholder: 'Reemplazar por' }),
      n = h('span', { role: 'status' });
    fbox = h(
      'div.buscar',
      a,
      n,
      ib('izq', 'Anterior', () => step(-1)),
      ib('der', 'Siguiente', () => step(1)),
      b,
      btn('Reemplazar', () => rep(false)),
      btn('Todos', () => rep(true)),
      ib('x', 'Cerrar', find),
    );
    bar.after(fbox);
    a.focus();
  }
  wrap.append(bar, ed);
  wrap.content = () => clean(ed.innerHTML);
  mark();
  return wrap;
}
export function toMarkdown(html) {
  const t = h('div');
  t.innerHTML = clean(html);
  const kids = (n, d) => [...n.childNodes].map((c) => md(c, d)).join('');
  const md = (n, d = 0) => {
    if (n.nodeType === 3) return n.data.replace(/\s+/g, ' ');
    const k = () => kids(n, d);
    switch (n.tagName) {
      case 'H1':
      case 'H2':
      case 'H3':
      case 'H4':
        return '\n' + '#'.repeat(+n.tagName[1]) + ' ' + k().trim() + '\n';
      case 'P':
      case 'DIV':
        return '\n' + k().trim() + '\n';
      case 'BR':
        return '  \n';
      case 'HR':
        return '\n---\n';
      case 'B':
      case 'STRONG':
        return k().trim() ? `**${k().trim()}**` : '';
      case 'I':
      case 'EM':
        return k().trim() ? `*${k().trim()}*` : '';
      case 'S':
      case 'STRIKE':
        return `~~${k()}~~`;
      case 'A':
        return n.classList.contains('wl') ? `[[${n.textContent}]]` : `[${k()}](${n.href})`;
      case 'IMG':
        return `![](${n.src})`;
      case 'UL':
      case 'OL':
        return (
          (d ? '' : '\n') +
          [...n.children]
            .map((c, i) =>
              /^[UO]L$/.test(c.tagName)
                ? md(c, d + 1)
                : '  '.repeat(d) + (n.tagName === 'OL' ? `${i + 1}. ` : '- ') + md(c, d + 1).trim() + '\n',
            )
            .join('')
        );
      case 'INPUT':
        return n.checked ? '[x] ' : '[ ] ';
      case 'BLOCKQUOTE':
        return (
          '\n' +
          k()
            .trim()
            .split('\n')
            .map((l) => '> ' + l)
            .join('\n') +
          '\n'
        );
      case 'TABLE':
        return (
          '\n' +
          [...n.rows]
            .map(
              (r, i) =>
                '| ' +
                [...r.cells].map((c) => kids(c, 0).trim().replace(/\n+/g, ' ')).join(' | ') +
                ' |' +
                (i ? '' : '\n|' + ' --- |'.repeat(r.cells.length)),
            )
            .join('\n') +
          '\n'
        );
      default:
        return k();
    }
  };
  return (
    kids(t, 0)
      .replace(/\n{3,}/g, '\n\n')
      .trim() + '\n'
  );
}
