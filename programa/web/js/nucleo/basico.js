// Lo más básico: buscar y crear elementos, números y textos.

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
// sin randomUUID: no existe en los móviles que entran por http
export const uid = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, '0')).join('');
export const norm = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
export const sign = (n) => (n < 0 ? '−' + -n : '+' + n);
export const mod = (v) => Math.floor((v - 10) / 2);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const num = (v) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 }).format(v);
export const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
export const byName = (a, b) => a.name.localeCompare(b.name, 'es', { numeric: true });
export const debounce = (f, ms) => {
  let t;
  return (...a) => {
    clearTimeout(t);
    t = setTimeout(() => f(...a), ms);
  };
};

export function h(tag, attrs, ...kids) {
  if (attrs == null || typeof attrs !== 'object' || attrs.nodeType || Array.isArray(attrs)) {
    kids.unshift(attrs);
    attrs = {};
  }
  const [t, ...cls] = tag.split('.');
  const e = document.createElement(t || 'div');
  if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className += (e.className ? ' ' : '') + v;
    else if (k === 'style' && typeof v === 'object')
      for (const [p, x] of Object.entries(v))
        p.startsWith('--') ? e.style.setProperty(p, x) : (e.style[p] = x);
    else if (['value', 'checked', 'selected', 'disabled', 'innerHTML', 'indeterminate'].includes(k)) e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(
    ...kids
      .flat(9)
      .filter((x) => x != null && x !== false && x !== '')
      .map((x) => (x.nodeType ? x : String(x))),
  );
  return e;
}
