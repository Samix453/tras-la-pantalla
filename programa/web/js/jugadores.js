// Pantalla para los jugadores: solo mapa revelado, imágenes, turnos y tiradas que el máster enseñe.
import { S, h, boot, openCampaign, onChange, get, list, clamp } from './nucleo.js';
import { paint } from './lamina.js';
import { resolve } from './mapa.js';
import { fight, entries } from './mesa.js';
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
  timer;
const wake = () => {
  raf ||= requestAnimationFrame(draw);
};
function draw() {
  raf = 0;
  const s = get('shared', 'shared') || {},
    m = !s.img && get('maps', s.map);
  pic.hidden = !s.img;
  if (s.img && pic.getAttribute('src') !== s.img) pic.src = s.img;
  cv.hidden = !m;
  if (m) {
    const v = s.view || { x: m.w / 2, y: m.h / 2, w: m.w, h: m.h },
      z = Math.min(W / v.w, H / v.h);
    paint(g, m, {
      W,
      H,
      cam: { z, x: W / 2 - v.x * z, y: H / 2 - v.y * z },
      tokens: resolve(m),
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
        g.strokeStyle = css.getPropertyValue('--mal');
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
  const e = fight(),
    show = s.order && e?.round;
  order.hidden = !show;
  if (show)
    order.replaceChildren(
      ...entries(e)
        .filter((x) => !x.m?.hidden && (x.pc || x.vit.hp > 0))
        .map((x) =>
          h(
            'li',
            { class: x.id === e.turn ? 'turno' : '' },
            x.name,
            !x.pc && x.vit.hp <= x.max / 2 && h('small', 'malherido'),
          ),
        ),
    );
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
document.querySelector('#completa').onclick = () =>
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
await boot();
await openCampaign(location.hash.slice(1));
apply();
size();
addEventListener('resize', size);
addEventListener('hashchange', (e) => (e.newURL ? location.reload() : wake())); // sin newURL: aviso interno de datos puestos al día
onChange((c) => {
  if (c === 'settings') {
    apply();
    size();
  }
  wake();
});
