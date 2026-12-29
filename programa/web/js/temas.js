// Temas, letras y tamaño. Se guardan una vez para todas las campañas.
import { S, h, ib, btn, get, save, dialog, field, select, input, $ } from './nucleo.js';

// fondo, panel, panel alto, raya, tinta, tinta suave, viva (lo que se toca, la vida), mal (daño, peligro), claro
export const TEMAS = {
  Horizonte: ['#101916', '#17201e', '#29312c', '#485046', '#fff6db', '#c4c6b8', '#8ce2bf', '#ff8977'],
  Cardenillo: ['#0f1514', '#161e1c', '#202b28', '#33423d', '#e9ebe2', '#a3b0a8', '#6fc2a8', '#e0705a'],
  Lacre: ['#17100f', '#211716', '#2e201e', '#4a3431', '#f0e6de', '#b9a59c', '#e5b562', '#ee6a5a'],
  Abismo: ['#0c121b', '#131b27', '#1c2736', '#2e3d52', '#e4eaf2', '#9dacc0', '#7db4ee', '#f08a6c'],
  Belladona: ['#130f19', '#1c1625', '#281f35', '#413454', '#ece6f2', '#aea2bd', '#c6a4f0', '#ff7a8a'],
  Musgo: ['#12140d', '#1a1d13', '#262a1b', '#3e4430', '#eceadb', '#aeb098', '#b5c95a', '#ea7d4e'],
  Hierro: ['#121212', '#1b1b1c', '#282829', '#414143', '#eeeeec', '#adadab', '#d9d9d4', '#ee6055'],
  Contraste: ['#000000', '#0b0b0b', '#1b1b1b', '#7a7a7a', '#ffffff', '#dadada', '#ffe14d', '#ff8370'],
  Pergamino: ['#dccfae', '#e8ddc1', '#f1e8d2', '#b3a27a', '#2a2116', '#5f5138', '#1d5c50', '#9c2f1f', 1],
};
const TITULOS = [
  'Grenze Gotisch',
  'Almendra',
  'Pirata One',
  'IM Fell English',
  'Alegreya',
  'Alegreya Sans',
  'Fira Sans Condensed',
];
const TEXTOS = ['Alegreya Sans', 'Atkinson Hyperlegible', 'Alegreya', 'Fira Sans Condensed', 'Segoe UI'];
export const DEF = {
  id: 'ui',
  theme: 'Horizonte',
  title: 'Alegreya',
  body: 'Alegreya Sans',
  size: 19,
};
export const ui = () => ({ ...DEF, ...get('settings', 'ui') });
const lum = (x) => {
  const c = [1, 3, 5]
    .map((i) => parseInt(x.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
};
export const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const over = (x) => (contrast(x, '#111111') > contrast(x, '#ffffff') ? '#111111' : '#ffffff');
export function apply(u = ui()) {
  const t = TEMAS[u.theme] || TEMAS[DEF.theme],
    viva = u.viva || t[6],
    mal = u.mal || t[7],
    r = document.documentElement.style;
  ['fondo', 'panel', 'panel2', 'raya', 'tinta', 'tinta2'].forEach((k, i) => r.setProperty('--' + k, t[i]));
  Object.entries({
    viva,
    mal,
    'sobre-viva': over(viva),
    'sobre-mal': over(mal),
    titulo: `'${u.title}'`,
    texto: `'${u.body}'`,
    base: u.size + 'px',
    nodo: t[8] ? '38%' : '62%',
  }).forEach(([k, v]) => r.setProperty('--' + k, v));
  document.documentElement.dataset.tema = u.theme;
  document.documentElement.style.colorScheme = t[8] ? 'light' : 'dark';
  $('meta[name=theme-color]')?.setAttribute('content', t[0]);
}
// texto exigido por la licencia del SRD: no cambiar
const LEGAL = [
  'Esta obra incluye materiales extraídos del Documento de referencia del sistema 5.1 (“SRD 5.1”) de Wizards of the Coast LLC, que está disponible en https://dnd.wizards.com/es/resources/systems-reference-document. El SRD 5.1 tiene la licencia Creative Commons Atribución/Reconocimiento 4.0 Licencia Pública Internacional, que está disponible en https://creativecommons.org/licenses/by/4.0/legalcode.es.',
  'Letras de Google Fonts con licencia SIL Open Font License 1.1.',
];
export function themeDialog() {
  const set = (p) => {
    const u = { ...ui(), ...p };
    for (const k in p) if (p[k] == null) delete u[k];
    save('settings', u);
    apply(u);
    draw();
  };
  const box = h('div.temas');
  const draw = () => {
    const u = ui(),
      t = TEMAS[u.theme] || TEMAS[DEF.theme],
      foc = document.activeElement?.name;
    box.replaceChildren(
      h(
        'div.muestras',
        Object.entries(TEMAS).map(([n, c]) =>
          h(
            'button',
            {
              type: 'button',
              name: n,
              'aria-pressed': String(n === u.theme),
              style: { background: c[0], color: c[4], borderColor: c[3] },
              onclick: () => set({ theme: n, viva: null, mal: null }),
            },
            h('i', { style: { background: c[6] } }),
            h('i', { style: { background: c[7] } }),
            n,
          ),
        ),
      ),
      h(
        'div.rejilla',
        field(
          'Títulos',
          select(TITULOS, u.title, (v) => set({ title: v }), { name: 'tit' }),
        ),
        field(
          'Texto',
          select(TEXTOS, u.body, (v) => set({ body: v }), { name: 'txt' }),
        ),
        field(
          'Tamaño · ' + u.size + ' px',
          h('input', {
            type: 'range',
            name: 'tam',
            min: 15,
            max: 28,
            value: u.size,
            oninput: (e) => {
              e.target.closest('.campo').querySelector('span').textContent = 'Tamaño · ' + e.target.value + ' px';
              apply({ ...ui(), size: +e.target.value });
            },
            onchange: (e) => set({ size: +e.target.value }),
          }),
        ),
        field(
          'Acción y vida',
          h('input', {
            type: 'color',
            name: 'viva',
            value: u.viva || t[6],
            onchange: (e) => set({ viva: e.target.value }),
          }),
        ),
        field(
          'Daño y peligro',
          h('input', {
            type: 'color',
            name: 'mal',
            value: u.mal || t[7],
            onchange: (e) => set({ mal: e.target.value }),
          }),
        ),
      ),
      h('div.par',
        btn('Restablecer aspecto', () => set({ ...DEF, viva: null, mal: null }), {}, 'refrescar'),
      ),
      h(
        'details',
        h('summary', 'Licencias'),
        LEGAL.map((t) => h('p', h('small', t))),
      ),
    );
    foc && box.querySelector(`[name="${foc}"]`)?.focus();
  };
  draw();
  dialog('Aspecto', () => box, { wide: true });
}
