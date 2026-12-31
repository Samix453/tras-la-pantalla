// Pantalla para los jugadores: solo mapa revelado, imágenes, turnos y tiradas que el máster enseñe.
import { S, h, boot, openCampaign, onChange, get } from './nucleo.js';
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
  const s = get('shared', 'shared') || {},
    m = !s.img && get('maps', s.map);
  pic.hidden = !s.img;
  if (s.img && pic.getAttribute('src') !== s.img) pic.src = s.img;
  pic.classList.toggle('espera', s.img === '/horizonte.png');
  const e = fight(),
    visible = s.order && e?.round
      ? entries(e).filter(x => !x.m?.hidden && (x.pc || x.vit.hp > 0))
      : [];
  const key = JSON.stringify(visible.map(x => [x.name, x.id === e.turn, !x.pc && x.vit.hp <= x.max / 2]));
  if (key !== last.order) {
    last.order = key;
    order.hidden = !visible.length;
    order.replaceChildren(...visible.map(x =>
      h('li', { class: x.id === e.turn ? 'turno' : '' }, x.name,
        !x.pc && x.vit.hp <= x.max / 2 && h('small', 'malherido')),
    ));
    order.querySelector('.turno')?.scrollIntoView({ block: 'nearest' });
  }
  if (s.black && !s.img && !m && last.roll === s.roll?.id && !last.black) dice.hidden = true;
  last.black = s.black;
  cv.hidden = !m;
  if (m) {
    const tokens = resolve(m),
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
document.querySelector('#completa').onclick = () =>
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
await boot();
await openCampaign(location.hash.slice(1));
apply();
size();
document.fonts.ready.then(wake);
addEventListener('resize', size);
addEventListener('hashchange', (e) => (e.newURL ? location.reload() : wake())); // sin newURL: aviso interno de datos puestos al día
onChange((c) => {
  if (c === 'settings') {
    apply();
    size();
  }
  wake();
});
