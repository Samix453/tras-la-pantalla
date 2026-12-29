// Iconos (trazos SVG) y botones.
import { h } from './basico.js';

const P = {
  sello: 'M12 1L15 7L22 11V17L12 23L2 17V11L9 7Z M2 17L9 13L12 7L15 13L22 17 M9 13L12 18L15 13 M12 18V23 M3 5L6 7 M21 5L18 7',
  plegar: 'M3 4H21V20H3Z M9 4V20 M16 9L13 12L16 15',
  mesa: 'M12 2L22 8V16L12 22L2 16V8Z M12 2V7L4 16H20L12 7 M2 8L7 12 M22 8L17 12 M9 16L12 22L15 16',
  mapa: 'M2 6L9 3L15 6L22 3V18L15 21L9 18L2 21Z M9 3V9 M9 15V18 M15 6V12 M15 18V21 M6 13L9 10L13 15L17 11L19 13',
  personajes: 'M12 2L20 5V11Q20 18 12 22Q4 18 4 11V5Z M12 6L15 11L12 16L9 11Z',
  mundo: 'M2 5Q8 4 12 7Q16 4 22 5V19Q16 18 12 21Q8 18 2 19Z M12 7V21 M5 14L7 10L9 14 M15 10L19 9 M15 14L19 13',
  conexiones: 'M12 2L16 6L12 10L8 6Z M5 13L9 17L5 21L1 17Z M19 13L23 17L19 21L15 17Z M9 7L5 13 M15 7L19 13 M9 17H15',
  documentos: 'M3 21L16 8 M6 18Q6 6 21 3L19 10L14 12H18Q15 18 6 18Z',
  hojas: 'M3 4H21V20H3Z M3 9H21 M3 14.5H21 M9 4V20 M15 9V20',
  bestiario: 'M3 3L8 8L12 6L16 8L21 3L20 12L16 19L12 22L8 19L4 12Z M6 12L10 14 M18 12L14 14 M10 18H14',
  arsenal: 'M21 3L20 9L10 17L7 14L15 4Z M5 12L12 19 M8 16L4 20 M3 19L5 21 M10 14L17 7',
  conjuros: 'M12 2L15 9L22 12L15 15L12 22L9 15L2 12L9 9Z M4 4L6 6 M18 18L20 20 M4 20L6 18 M18 6L20 4',
  reglas: 'M6 3H18Q21 3 21 6V8H17 M17 6Q17 3 19 3 M17 6V18Q17 21 14 21H5Q2 21 2 17H12Q12 21 14 21 M6 17V3 M9 8H14 M9 12H13',
  azar: 'M3 7H6Q8 7 12 12T18 17H21 M18 14L21 17L18 20 M3 17H6L9 14 M15 10L18 7H21 M18 4L21 7L18 10',
  dados: 'M4 8l8-5 8 5v8l-8 5-8-5zM4 8l8 5 8-5M12 13v8',
  temas:
    'M12 3a9 9 0 100 18c2 0 2-1.500 1.500-2.500-.8-1.500.3-3 2-3H18a3 3 0 003-3c0-5.500-4-9.500-9-9.500zM7.500 12a1 1 0 100-2 1 1 0 000 2zM11 8a1 1 0 100-2 1 1 0 000 2zM15.500 9a1 1 0 100-2 1 1 0 000 2z',
  buscar: 'M10.500 17a6.500 6.500 0 100-13 6.500 6.500 0 000 13zM15.500 15.500L21 21',
  mas: 'M12 5v14M5 12h14',
  menos: 'M5 12h14',
  x: 'M6 6l12 12M18 6L6 18',
  ok: 'M5 13l4 4L19 7',
  casa: 'M3 11l9-8 9 8M5 10v11h14V10M10 21v-6h4v6',
  girar: 'M20 12a8 8 0 11-3-6.200M20 3v5h-5',
  basura: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6',
  editar: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  copiar: 'M8 8h12v12H8zM16 8V4H4v12h4',
  ojo: 'M2 12c3-5 6-7 10-7s7 2 10 7c-3 5-6 7-10 7s-7-2-10-7zM12 15a3 3 0 100-6 3 3 0 000 6z',
  ojono:
    'M3 3l18 18M6 7c-1.500 1.200-2.800 2.800-4 5 3 5 6 7 10 7 1.700 0 3.200-.4 4.700-1.200M10 5.200A10 10 0 0112 5c4 0 7 2 10 7-.8 1.300-1.600 2.400-2.500 3.300',
  puntos: 'M4 12a1 1 0 102 0 1 1 0 10-2 0zM11 12a1 1 0 102 0 1 1 0 10-2 0zM18 12a1 1 0 102 0 1 1 0 10-2 0z',
  izq: 'M15 5l-7 7 7 7',
  der: 'M9 5l7 7-7 7',
  abajo: 'M5 9l7 7 7-7',
  subir: 'M12 20V5M6 11l6-6 6 6',
  bajar: 'M12 4v15M6 13l6 6 6-6',
  refrescar: 'M20 11a8 8 0 00-14-4L3 10M3 4v6h6M4 13a8 8 0 0014 4l3-3M21 20v-6h-6',
  enlace: 'M10 14a4 4 0 006 0l3-3a4 4 0 00-6-6l-1 1M14 10a4 4 0 00-6 0l-3 3a4 4 0 006 6l1-1',
  imagen: 'M3 5h18v14H3zM3 16l5-5 5 5 3-3 5 4M15 10h.01',
  pantalla: 'M3 4h18v12H3zM8 21h8M12 16v5',
  corazon: 'M12 20C5 15 3 12 3 8.500A4.500 4.500 0 0112 7a4.500 4.500 0 019 1.500C21 12 19 15 12 20z',
  mano: 'M5 3l14 8-6 2-3 6z',
  regla: 'M3 16L16 3l5 5L8 21zM7 12l2 2M10 9l3 3M13 6l2 2',
  niebla: 'M7 15a4 4 0 010-8 5 5 0 019.500 1A3.500 3.500 0 0117 15zM5 19h10M18 19h1',
  pincel: 'M20 4L10 14M10 14c-3-1-5 1-5 3s-1 3-2 3c4 1 8 0 8-4z',
  lapiz: 'M4 20l1-4L16 5l3 3L8 19z',
  plantilla: 'M4 19L12 4l8 15a16 16 0 01-16 0z',
  borrar: 'M8 20h12M5 15L14 6l5 5-8 8H8z',
  centro: 'M12 3v5M12 16v5M3 12h5M16 12h5M12 13a1 1 0 100-2 1 1 0 000 2z',
  bajarA: 'M12 4v11M7 11l5 5 5-5M4 20h16',
  subirA: 'M12 16V5M7 9l5-5 5 5M4 20h16',
  estrella: 'M12 3l2.700 6 6.300.6-4.800 4.300 1.500 6.300L12 17l-5.700 3.200 1.500-6.300L3 9.600 9.300 9z',
  ampliar: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  deshacer: 'M4 9h10a6 6 0 010 12H8M4 9l5-5M4 9l5 5',
  rehacer: 'M20 9H10a6 6 0 000 12h6M20 9l-5-5M20 9l-5 5',
  persona: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-5 3.500-7 8-7s8 2 8 7',
  enemigo: 'M12 3l3 5 5-1-2 5 3 4-5 1-1 4-3-3-3 3-1-4-5-1 3-4-2-5 5 1z',
};
export const icon = (n, size) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('class', 'ico');
  s.setAttribute('aria-hidden', 'true');
  if (size) s.style.fontSize = size + 'px';
  s.innerHTML = `<path d="${P[n] || ''}"/>`;
  return s;
};
/** Botón de solo icono: el nombre va al lector de pantalla y al pasar el ratón. */
export const ib = (n, label, onclick, extra = {}) =>
  h('button.ib', { type: 'button', 'aria-label': label, title: label, onclick, ...extra }, icon(n));
export const btn = (label, onclick, extra = {}, ic) =>
  h('button.btn', { type: 'button', onclick, ...extra }, ic && icon(ic), label);
