// Limpieza del HTML que viene de fuera.

const TAGS = new Set(
  'P DIV H1 H2 H3 H4 BR HR B STRONG I EM U S STRIKE DEL SUB SUP MARK SPAN FONT A UL OL LI TABLE TBODY THEAD TR TD TH BLOCKQUOTE PRE CODE IMG DETAILS SUMMARY INPUT'.split(
    ' ',
  ),
);
const CSS = [
  'color',
  'background-color',
  'text-align',
  'font-size',
  'font-family',
  'font-weight',
  'font-style',
  'text-decoration',
  'text-decoration-line',
  'margin-left',
  'width',
  'float',
];
/** Deja solo etiquetas y estilos de texto: nada que ejecute código. */
export function clean(html) {
  const doc = new DOMParser().parseFromString(html || '', 'text/html');
  const walk = (n) => {
    for (const c of [...n.childNodes]) {
      if (c.nodeType === 8) {
        c.remove();
        continue;
      }
      if (c.nodeType !== 1) continue;
      if (/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|TEMPLATE|SVG|MATH|TITLE|META|LINK)$/i.test(c.tagName)) {
        c.remove();
        continue;
      }
      walk(c);
      if (!TAGS.has(c.tagName)) {
        c.replaceWith(...c.childNodes);
        continue;
      }
      const st = CSS.map((p) => [p, c.style.getPropertyValue(p)]).filter(
        (x) => x[1] && x[1] !== '1.05rem' && !/url|expression/i.test(x[1]),
      );
      for (const a of [...c.attributes]) {
        const v = a.value;
        const ok =
          a.name === 'href'
            ? /^(https?:|mailto:|#)/i.test(v)
            : a.name === 'src'
              ? /^(https?:|\/archivos\/|data:image\/(png|jpe?g|gif|webp))/i.test(v)
              : a.name === 'class'
                ? /^(wl|leer|secreto|salto|tareas|hecha)( |$)/.test(v)
                : a.name === 'type'
                  ? v === 'checkbox'
                  : [
                      'data-ref',
                      'checked',
                      'open',
                      'colspan',
                      'rowspan',
                      'alt',
                      'color',
                      'contenteditable',
                    ].includes(a.name);
        if (!ok) c.removeAttribute(a.name);
      }
      if (st.length) c.style.cssText = st.map((x) => x.join(':')).join(';');
      if (c.tagName === 'INPUT' && c.type !== 'checkbox') c.remove();
      if (c.tagName === 'A' && c.href) {
        c.target = '_blank';
        c.rel = 'noopener noreferrer';
      }
      if (c.tagName === 'IMG') c.referrerPolicy = 'no-referrer';
    }
  };
  walk(doc.body);
  return doc.body.innerHTML.replaceAll('\u2063', '');
}
