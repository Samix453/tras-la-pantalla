// Iconos (trazos SVG) y botones.
import { h } from './basico.js';

const P = {
  mesa: 'M12 2l9 5v10l-9 5-9-5V7zM12 2l-5 6h10zM7 8l5 9 5-9M3 7l4 1M21 7l-4 1M12 17v5M3 17l9 0M21 17l-9 0',
  mapa: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',
  personajes: 'M12 2l8 3v6c0 5-3.4 9-8 11-4.600-2-8-6-8-11V5zM12 2v20M4 11h16',
  mundo: 'M4 4h6a2 2 0 012 2v14a2 2 0 00-2-2H4zM20 4h-6a2 2 0 00-2 2v14a2 2 0 012-2h6z',
  conexiones:
    'M6 9a3 3 0 100-6 3 3 0 000 6zM18 12a3 3 0 100-6 3 3 0 000 6zM9 21a3 3 0 100-6 3 3 0 000 6zM8.800 7l6.400 1.500M7 9l1.500 6M16 11.500l-5 4.500',
  documentos: 'M20 3c-7 1-12 6-14 14l-2 4M6 17c6 0 9-2 11-6h-4c4-1 6-4 7-8',
  hojas: 'M3 4h18v16H3zM3 9h18M3 14.500h18M9 4v16M15 4v16',
  bestiario:
    'M5 13a7 8 0 1114 0c0 2-1 3-2 4v3H7v-3c-1-1-2-2-2-4zM9 13.500a1 1 0 100-3 1 1 0 000 3zM15 13.500a1 1 0 100-3 1 1 0 000 3zM10 20v-3M14 20v-3M12 14l-1 2h2z',
  arsenal: 'M20 3l-1 5-9 9-3-3 9-9zM5 12l7 7M8.500 15.500L4 20M3 19l2 2',
  conjuros: 'M12 3c1 4 5 5 5 10a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-5 1-9zM6 21h12',
  reglas: 'M6 3h12a2 2 0 012 2v2h-4M16 5v13a3 3 0 01-3 3H6a3 3 0 003-3V5a2 2 0 00-4 0v2h4M12 9h1M12 13h1',
  azar: 'M3 7h4l10 10h4M18 14l3 3-3 3M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3',
  dados: 'M4 8l8-5 8 5v8l-8 5-8-5zM4 8l8 5 8-5M12 13v8',
  temas:
    'M12 3a9 9 0 100 18c2 0 2-1.500 1.500-2.500-.8-1.500.3-3 2-3H18a3 3 0 003-3c0-5.500-4-9.500-9-9.500zM7.500 12a1 1 0 100-2 1 1 0 000 2zM11 8a1 1 0 100-2 1 1 0 000 2zM15.500 9a1 1 0 100-2 1 1 0 000 2z',
  buscar: 'M10.500 17a6.500 6.500 0 100-13 6.500 6.500 0 000 13zM15.500 15.500L21 21',
  mas: 'M12 5v14M5 12h14',
  menos: 'M5 12h14',
  x: 'M6 6l12 12M18 6L6 18',
  ok: 'M5 13l4 4L19 7',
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
