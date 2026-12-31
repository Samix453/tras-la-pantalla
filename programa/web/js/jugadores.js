// Pantalla para los jugadores: solo mapa revelado, imágenes, turnos y tiradas que el máster enseñe.
// Es la misma página en la ventana de este equipo y en el enlace: solo cambia de dónde llega la vista.
import { h, boot, openCampaign, onChange } from './nucleo.js';
import { paint, image, olvidar } from './lamina.js';
import { apply } from './temas.js';

const cv = document.querySelector('canvas'),
  g = cv.getContext('2d'),
  pic = document.querySelector('#imagen'),
  order = document.querySelector('#turnos'),
  dice = document.querySelector('#tirada');
let W,
  H,
  css,
  raf = 0,
  ping = null,
  last = {},
  timer,
  s = { tokens: [], turnos: [] }; // lo que hay que enseñar: vista.js
const wake = () => {
  raf ||= requestAnimationFrame(draw);
};
// El encuadre solo depende de lo que ya se ve en la proyección.
function frame(m, tokens) {
  const full = { x: m.w / 2, y: m.h / 2, w: m.w, h: m.h };
  if (!m.fog) return full;
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  function include(x, y, size) {
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x + size);
    bottom = Math.max(bottom, y + size);
  }
  for (let i = 0; i < m.w * m.h; i++)
    if (m.seen?.[i] === '1') include(i % m.w, Math.floor(i / m.w), 1);
  for (const t of tokens) if (t.pc && !t.hidden) include(t.x, t.y, t.s);
  if (!Number.isFinite(left)) return full;
  return {
    x: (left + right) / 2,
    y: (top + bottom) / 2,
    w: Math.max(8, right - left + 2),
    h: Math.max(6, bottom - top + 2),
  };
}
function draw() {
  raf = 0;
  const m = s.m;
  pic.hidden = !s.img;
  if (s.img && pic.getAttribute('src') !== s.img) pic.src = s.img;
  pic.classList.toggle('espera', s.img === '/horizonte.png');
  const key = JSON.stringify(s.turnos);
  if (key !== last.order) {
    last.order = key;
    order.hidden = !s.turnos.length;
    order.replaceChildren(
      ...s.turnos.map((x) => h('li', { class: x.on ? 'turno' : '' }, x.name, x.herido && h('small', 'malherido'))),
    );
    order.querySelector('.turno')?.scrollIntoView({ block: 'nearest' });
  }
  if (s.black && !s.img && !m && last.roll === s.roll?.id && !last.black) dice.hidden = true;
  last.black = s.black;
  cv.hidden = !m;
  if (m) {
    const tokens = s.tokens,
      v = s.view || (s.auto ? frame(m, tokens) : { x: m.w / 2, y: m.h / 2, w: m.w, h: m.h }),
      width = W - (order.hidden ? 0 : Math.min(W * .4, order.offsetWidth + 32)),
      z = Math.min(width / v.w, H / v.h);
    paint(g, m, {
      W,
      H,
      cam: { z, x: width / 2 - v.x * z, y: H / 2 - v.y * z },
      tokens,
      player: true,
      css,
      ready: wake,
      extra: (g, z) => {
        if (!ping) return;
        const k = (performance.now() - ping.t) / 1400;
        if (k > 1) {
          ping = null;
          return;
        }
        g.strokeStyle = css.getPropertyValue('--viva');
        g.lineWidth = 4 / z;
        g.globalAlpha = 1 - k;
        for (const q of [k, k * 0.55]) {
          g.beginPath();
          g.arc(ping.x, ping.y, q * 3, 0, 7);
          g.stroke();
        }
        g.globalAlpha = 1;
        wake();
      },
    });
  }
  if (s.roll && s.roll.id !== last.roll) {
    const first = last.roll === undefined;
    last.roll = s.roll.id;
    if (!first) {
      dice.replaceChildren(h('span', s.roll.label || ''), h('strong', String(s.roll.total)));
      dice.className = s.roll.crit > 0 ? 'critico' : s.roll.crit < 0 ? 'pifia' : '';
      dice.hidden = false;
      clearTimeout(timer);
      timer = setTimeout(() => {
        dice.hidden = true;
      }, 7000);
    }
  } else last.roll ??= null;
  if (s.ping && s.ping.id !== last.ping) {
    if (last.ping !== undefined) {
      ping = { ...s.ping, t: performance.now() };
      wake();
    }
    last.ping = s.ping.id;
  } else last.ping ??= null;
}
const size = () => {
  W = innerWidth;
  H = innerHeight;
  cv.width = W * devicePixelRatio;
  cv.height = H * devicePixelRatio;
  css = getComputedStyle(document.body);
  wake();
};
const poner = (v) => {
  const tema = JSON.stringify(v.tema);
  s = v;
  if (tema && tema !== last.tema) {
    last.tema = tema;
    apply(v.tema);
    size();
  }
  wake();
};
const completa = document.querySelector('#completa');
completa.hidden = !document.fullscreenEnabled; // en iPhone no se puede
completa.onclick = () =>
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
size();
document.fonts.ready.then(wake);
addEventListener('resize', size);
if (location.pathname === '/jugadores') {
  const { vista } = await import('./vista.js'),
    leer = () => poner(vista());
  await boot();
  await openCampaign(location.hash.slice(1));
  leer();
  addEventListener('hashchange', (e) => (e.newURL ? location.reload() : leer())); // sin newURL: aviso interno de datos puestos al día
  onChange(leer);
} else {
  let n = 0;
  new EventSource('eventos').onmessage = (e) => {
    const v = JSON.parse(e.data),
      yo = ++n,
      viejo = s.m?.img,
      nuevo = v.m?.img;
    const listo = () => {
      if (yo !== n) return;
      poner(v);
      if (viejo && viejo !== nuevo) olvidar(viejo); // en una partida larga llenarían el móvil
    };
    if (!nuevo || nuevo === viejo) return listo();
    olvidar(nuevo); // por si se cortó a medias
    image(nuevo, listo); // hasta que carga se queda lo anterior, sin parpadeo
  };
}
