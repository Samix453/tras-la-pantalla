// Lista a la izquierda, detalle a la derecha. La usan bestiario, arsenal, conjuros, mundo, documentos y hojas.
import { h, ib, icon, $, debounce } from './nucleo.js';

const scrolls = {};
export function split(root, { coll, filt, cur, rows, row, href, tools, add, detail, redraw, group, empty }) {
  const old = $('.lado', root)?.dataset.coll === coll && root;
  const nav = h('div.filas', {
    onscroll: (e) => {
      scrolls[coll] = e.target.scrollTop;
    },
  });
  // shortcut: pinta 400 filas; con más, se afina buscando
  let last;
  for (const r of rows.slice(0, 400)) {
    const g = group?.(r);
    if (g != null && g !== last) nav.append(h('h2', (last = g)));
    nav.append(h('a', { href: href(r), 'aria-current': r === cur ? 'true' : null }, row(r)));
  }
  const pane = h('div.detalle', { tabindex: '-1' }, detail || (!rows.length && empty) || null);
  if (old && $('input[type=search]', root)) {
    // conserva el cursor del buscador
    $('.filas', root).replaceWith(nav);
    $('.herramientas', root)?.replaceWith(h('div.herramientas', tools));
    if ($('.detalle', root).dataset.id !== (cur?.id || '') || detail) $('.detalle', root).replaceWith(pane);
  } else {
    const q = h('input', {
      type: 'search',
      placeholder: 'Buscar',
      'aria-label': 'Buscar en la lista',
      value: filt.q,
      oninput: debounce(() => {
        filt.q = q.value;
        redraw();
      }, 120),
    });
    root.replaceChildren(
      h(
        'div.partida',
        h(
          'div.lado',
          { 'data-coll': coll },
          h('div.par', q, add && ib('mas', add[0], add[1], { class: 'pri' })),
          h('div.herramientas', tools),
          nav,
        ),
        pane,
      ),
    );
  }
  pane.dataset.id = cur?.id || '';
  root.firstChild.classList.toggle('abierta', !!cur);
  if (cur)
    pane.prepend(h('a.volver.btn', { href: '#/' + location.hash.split('/')[1] }, icon('izq'), 'Lista'));
  nav.scrollTop = scrolls[coll] || 0;
  $('[aria-current=true]', nav)?.scrollIntoView({ block: 'nearest' });
}
