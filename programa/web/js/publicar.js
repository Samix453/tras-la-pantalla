// Enlace para los jugadores: manda su vista cada vez que cambia algo, con el mapa ya recortado por la niebla.
import { S, h, btn, api, dialog, toast, oops } from './nucleo.js';
import { paint } from './lamina.js';
import { vista, fichas } from './vista.js';
import { atender } from './pedidos.js';

let activo = null, // la partida que se comparte
  timer,
  ocupado = false,
  hecho = '',
  url = null;
export const compartiendo = () => !!activo && activo === S.c;

const programar = (ms = 250) => {
  if (!activo) return;
  clearTimeout(timer);
  timer = setTimeout(publicar, ms);
};
async function publicar() {
  if (!compartiendo()) return;
  if (ocupado) return programar();
  ocupado = true;
  try {
    const v = vista();
    if (v.m) v.m = await recortar(v.m);
    await api('jugadores/vista', { body: { c: activo, vista: v, fichas: fichas() } });
  } catch (e) {
    console.error(e);
    await estado().catch(() => {});
    programar(3000);
  } finally {
    ocupado = false;
  }
}
/** Suelo, imagen, objetos y dibujos van en una sola imagen: lo que tapa la niebla no llega a salir de aquí. */
export function dibujar(m, ready) {
  const px = Math.min(64, Math.floor(2800 / Math.max(m.w, m.h))),
    z = px / devicePixelRatio,
    cv = h('canvas', { width: m.w * px, height: m.h * px });
  paint(cv.getContext('2d'), m, {
    W: m.w * z,
    H: m.h * z,
    cam: { x: 0, y: 0, z },
    tokens: [],
    player: true,
    css: getComputedStyle(document.body),
    ready,
  });
  return cv;
}
async function recortar(m) {
  const { w, h: alto, fog, seen, img, cells, props, draws, grid } = m,
    clave = JSON.stringify([w, alto, fog, seen, img, cells, props, draws, grid]);
  if (clave !== hecho) {
    const cv = dibujar(m, () => {
      hecho = ''; // ha terminado de cargar una imagen: se repite
      programar();
    });
    const body = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.88));
    ({ url } = await api('jugadores/fondo', { body }));
    hecho = clave;
  }
  return { w, h: alto, fog: !!fog, ...(fog && { seen }), grid: false, img: url };
}
async function estado(body) {
  const s = await api('jugadores', body ? { body } : { method: 'GET' });
  activo = s.c;
  hecho = '';
  return s;
}
// Con varias ventanas abiertas, los recoge la primera que llega y las demás no encuentran nada.
const recoger = async () => {
  if (compartiendo()) (await api('jugadores/pedidos')).forEach(atender);
};
export async function inicio() {
  addEventListener('datos', () => programar());
  addEventListener('jugadores', () => recoger().catch(console.error));
  await estado();
  recoger().catch(console.error);
  programar();
}
export async function enlaceDialog() {
  try {
    const { enlace } = await estado({ c: S.c });
    programar(0);
    dialog('Enlace para jugadores', (close) => [
      h('p.enlace', enlace),
      h(
        'footer',
        btn('Dejar de compartir', () => {
          close();
          estado({ c: null }).catch(oops);
        }),
        btn(
          'Copiar',
          () => navigator.clipboard.writeText(enlace).then(() => toast('Copiado'), oops),
          { class: 'pri' },
          'copiar',
        ),
      ),
    ]);
  } catch (e) {
    oops(e);
  }
}
