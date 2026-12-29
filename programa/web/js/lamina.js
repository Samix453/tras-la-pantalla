// Dibuja un mapa sobre canvas. Lo comparten el editor del máster y la pantalla de jugadores.
import { arbol, enOrden, pintar } from './objetos.js';

export const TERR = {
  s: ['Suelo', '#6b6357'],
  m: ['Madera', '#7d5a3a'],
  g: ['Hierba', '#4f6b3a'],
  b: ['Bosque', '#2f4a2c'],
  t: ['Tierra', '#7a6244'],
  a: ['Agua', '#2f5f7d'],
  n: ['Nieve', '#c3ccd1'],
  l: ['Lava', '#c2481f'],
  p: ['Puerta', '#b98d4a'],
  x: ['Muro', '#26221f'],
};
const COPAS = ['#4f7a34', '#3f6b30', '#5d8238'];
export const TAM = { Diminuto: 0.5, Pequeño: 1, Mediano: 1, Grande: 2, Enorme: 3, Gargantuesco: 4 };
const imgs = {};
export function image(src, ready) {
  if (!src) return null;
  if (!imgs[src]) {
    const i = (imgs[src] = new Image());
    i.referrerPolicy = 'no-referrer';
    i.cb = new Set();
    i.onload = () => {
      i.ok = true;
      i.cb.forEach((f) => f());
      i.cb.clear();
    };
    i.src = src;
  }
  if (!imgs[src].ok) imgs[src].cb.add(ready);
  return imgs[src].ok ? imgs[src] : null;
}
const hash = (x, y) => {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
export const at = (s, m, x, y) => (x < 0 || y < 0 || x >= m.w || y >= m.h ? null : s?.[y * m.w + x]);
export const meters = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) * 1.5;

/** tokens: [{x, y, s, name, img, color, hp, max, foe, on, hidden, conds}] ya resueltos. */
export function paint(g, m, { W, H, cam, tokens, player, css, extra, ready, ghost }) {
  const dpr = devicePixelRatio || 1,
    z = cam.z;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = css.getPropertyValue('--fondo');
  g.fillRect(0, 0, W, H);
  g.translate(cam.x, cam.y);
  g.scale(z, z);
  const x0 = Math.max(0, Math.floor(-cam.x / z)),
    y0 = Math.max(0, Math.floor(-cam.y / z)),
    x1 = Math.min(m.w, Math.ceil((W - cam.x) / z)),
    y1 = Math.min(m.h, Math.ceil((H - cam.y) / z));
  g.save();
  g.beginPath();
  g.rect(0, 0, m.w, m.h);
  g.clip();
  g.fillStyle = '#151311';
  g.fillRect(0, 0, m.w, m.h);
  const bg = image(m.img, ready);
  if (bg) {
    g.imageSmoothingQuality = 'high';
    g.drawImage(bg, 0, 0, m.w, m.h);
  }
  if (m.cells)
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        const c = m.cells[y * m.w + x],
          t = TERR[c];
        if (!t) continue;
        const r = hash(x, y);
        g.fillStyle = c === 'b' ? TERR.g[1] : t[1];
        g.fillRect(x, y, 1.01, 1.01);
        g.fillStyle = `rgba(${r > 0.5 ? '255,255,255' : '0,0,0'},${Math.abs(r - 0.5) * (c === 'x' ? 0.1 : 0.18)})`;
        g.fillRect(x, y, 1.01, 1.01);
        if (z < 14) continue;
        g.lineWidth = 0.04;
        g.strokeStyle = 'rgba(0,0,0,.28)';
        g.beginPath();
        if (c === 'm') {
          for (const k of [0.33, 0.66]) {
            g.moveTo(x, y + k);
            g.lineTo(x + 1, y + k);
          }
          g.moveTo(x + r, y);
          g.lineTo(x + r, y + 0.33);
          g.moveTo(x + ((r * 7) % 1), y + 0.33);
          g.lineTo(x + ((r * 7) % 1), y + 0.66);
          g.stroke();
        } else if (c === 's') {
          if (r > 0.6) {
            g.moveTo(x + r * 0.5, y + 0.2);
            g.lineTo(x + 0.5, y + r * 0.7);
            g.lineTo(x + 0.8, y + 0.8);
            g.stroke();
          }
        } else if (c === 'a') {
          g.strokeStyle = 'rgba(255,255,255,.16)';
          const o = y + 0.25 + r * 0.5;
          g.moveTo(x + 0.15, o);
          g.quadraticCurveTo(x + 0.35, o - 0.15, x + 0.5, o);
          g.quadraticCurveTo(x + 0.65, o + 0.15, x + 0.85, o);
          g.stroke();
        } else if (c === 'g' || c === 't') {
          g.strokeStyle = c === 'g' ? 'rgba(170,205,120,.35)' : 'rgba(0,0,0,.25)';
          for (let k = 0; k < 3; k++) {
            const p = hash(x * 7 + k, y * 3),
              q = hash(x + k, y * 11);
            g.moveTo(x + p, y + q);
            g.lineTo(x + p + 0.05, y + q - 0.13);
          }
          g.stroke();
        } else if (c === 'l') {
          g.fillStyle = 'rgba(255,190,70,.55)';
          g.beginPath();
          g.arc(x + 0.2 + r * 0.6, y + 0.3 + hash(y, x) * 0.4, 0.1 + r * 0.12, 0, 7);
          g.fill();
        } else if (c === 'p') {
          g.strokeStyle = 'rgba(0,0,0,.6)';
          g.lineWidth = 0.07;
          g.strokeRect(x + 0.08, y + 0.08, 0.84, 0.84);
          g.beginPath();
          g.arc(x + 0.75, y + 0.5, 0.06, 0, 7);
          g.stroke();
        } else if (c === 'x') {
          const s = at(m.cells, m, x, y + 1);
          if (s && s !== 'x' && s !== ' ') {
            g.fillStyle = 'rgba(255,240,210,.14)';
            g.fillRect(x, y + 0.72, 1.01, 0.28);
          }
        }
      }
  // los árboles sobresalen de su casilla: van después del suelo y con un borde de una casilla más
  if (m.cells?.includes('b'))
    for (let y = Math.max(0, y0 - 1); y < Math.min(m.h, y1 + 1); y++)
      for (let x = Math.max(0, x0 - 1); x < Math.min(m.w, x1 + 1); x++) {
        if (m.cells[y * m.w + x] !== 'b') continue;
        const r = hash(x, y),
          s = 1.3 + ((r * 13) % 1) * 0.75,
          v = Math.floor(r * 997) % 5,
          mueve = (n) => 0.5 - s / 2 + (n - 0.5) * 0.6;
        arbol(g, x + mueve(r), y + mueve(hash(y + 31, x)), s, s, COPAS[v % 3], v, z * dpr < 22);
      }
  for (const o of enOrden(m.props)) pintar(g, o);
  for (const d of m.draws || []) shape(g, d, z);
  if (m.grid !== false && z > 9) {
    g.strokeStyle = m.img ? 'rgba(0,0,0,.35)' : 'rgba(255,255,255,.09)';
    g.lineWidth = 1 / z;
    g.beginPath();
    for (let x = x0; x <= x1; x++) {
      g.moveTo(x, y0);
      g.lineTo(x, y1);
    }
    for (let y = y0; y <= y1; y++) {
      g.moveTo(x0, y);
      g.lineTo(x1, y);
    }
    g.stroke();
  }
  const fogged = (t) => m.fog && at(m.seen, m, Math.floor(t.x + t.s / 2), Math.floor(t.y + t.s / 2)) !== '1';
  if (player)
    for (const t of tokens) if (!t.hidden && (t.pc || !fogged(t))) token(g, t, z, css, player, ready);
  g.restore();
  if (m.fog) {
    // en píxeles enteros: con bordes suavizados se colaban rendijas de lo que hay debajo
    const X = (x) => Math.round((cam.x + x * z) * dpr),
      Y = (y) => Math.round((cam.y + y * z) * dpr),
      e = player ? 1 : 0;
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = player ? '#0b0a0a' : 'rgba(8,8,10,.62)';
    for (let y = y0; y < y1; y++) {
      let s = -1;
      for (let x = x0; x <= x1; x++) {
        const dark = x < x1 && m.seen?.[y * m.w + x] !== '1';
        if (dark && s < 0) s = x;
        if (!dark && s >= 0) {
          g.fillRect(X(s) - e, Y(y) - e, X(x) - X(s) + 2 * e, Y(y + 1) - Y(y) + 2 * e);
          s = -1;
        }
      }
    }
    g.restore();
  }
  for (const t of tokens) if (!player || (!t.hidden && t.pc && fogged(t))) token(g, t, z, css, player, ready);
  if (ghost) shape(g, ghost, z);
  extra?.(g, z);
}
export function shape(g, d, z) {
  g.save();
  g.strokeStyle = d.c;
  g.fillStyle = d.c;
  g.lineWidth = d.k === 'libre' ? d.g || 0.12 : Math.max(0.05, 2 / z);
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  const [a, b] = d.p,
    r = b ? Math.hypot(b.x - a.x, b.y - a.y) : 0,
    an = b ? Math.atan2(b.y - a.y, b.x - a.x) : 0;
  if (d.k === 'libre') {
    d.p.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
    if (d.p.length === 1) g.lineTo(a.x + 0.01, a.y);
    g.stroke();
    return g.restore();
  }
  if (d.k === 'texto') {
    g.font = `700 ${d.g || 0.8}px ${getComputedStyle(document.body).fontFamily}`;
    g.textBaseline = 'middle';
    g.lineWidth = 0.12;
    g.strokeStyle = 'rgba(0,0,0,.75)';
    g.strokeText(d.t, a.x, a.y);
    g.fillText(d.t, a.x, a.y);
    return g.restore();
  }
  if (!b) return g.restore();
  if (d.k === 'circulo') g.arc(a.x, a.y, r, 0, 7);
  else if (d.k === 'cono') {
    const w = Math.atan(0.5);
    g.moveTo(a.x, a.y);
    g.lineTo(a.x + (r / Math.cos(w)) * Math.cos(an - w), a.y + (r / Math.cos(w)) * Math.sin(an - w));
    g.lineTo(a.x + (r / Math.cos(w)) * Math.cos(an + w), a.y + (r / Math.cos(w)) * Math.sin(an + w));
    g.closePath();
  } else if (d.k === 'linea') {
    const x = -Math.sin(an) / 2,
      y = Math.cos(an) / 2;
    g.moveTo(a.x + x, a.y + y);
    g.lineTo(b.x + x, b.y + y);
    g.lineTo(b.x - x, b.y - y);
    g.lineTo(a.x - x, a.y - y);
    g.closePath();
  } else if (d.k === 'cubo') {
    const l = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
    g.rect(b.x < a.x ? a.x - l : a.x, b.y < a.y ? a.y - l : a.y, l, l);
  }
  g.globalAlpha = 0.3;
  g.fill();
  g.globalAlpha = 1;
  g.stroke();
  g.restore();
}
function token(g, t, z, css, player, ready) {
  const r = (t.s / 2) * 0.9,
    x = t.x + t.s / 2,
    y = t.y + t.s / 2,
    dead = t.max && t.hp <= 0;
  g.save();
  g.globalAlpha = t.hidden ? 0.45 : dead ? 0.5 : 1;
  if (t.on) {
    g.fillStyle = css.getPropertyValue('--viva');
    g.globalAlpha *= 0.4;
    g.beginPath();
    g.arc(x, y, r + 0.16, 0, 7);
    g.fill();
    g.globalAlpha = t.hidden ? 0.45 : dead ? 0.5 : 1;
  }
  const col = t.color || css.getPropertyValue(t.foe ? '--mal' : '--viva');
  g.save();
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fillStyle = css.getPropertyValue('--panel2');
  g.fill();
  g.clip();
  const im = image(t.img, ready);
  if (im) {
    const k = Math.max((2 * r) / im.width, (2 * r) / im.height);
    g.drawImage(
      im,
      x - (im.width * k) / 2,
      y - Math.min((im.height * k) / 2, r),
      im.width * k,
      im.height * k,
    );
  } else {
    g.fillStyle = col;
    g.globalAlpha *= 0.3;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
    g.globalAlpha = t.hidden ? 0.45 : dead ? 0.5 : 1;
    g.fillStyle = css.getPropertyValue('--tinta');
    g.font = `700 ${r * 0.95}px ${css.fontFamily}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const n = t.name.match(/ (\d+)$/);
    g.fillText(t.name.slice(0, n ? 1 : 2) + (n ? n[1] : ''), x, y + r * 0.06);
  }
  g.restore();
  g.lineWidth = Math.max(0.06, 2.5 / z);
  g.strokeStyle = col;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.stroke();
  if (dead) {
    g.strokeStyle = css.getPropertyValue('--mal');
    g.lineWidth = 0.1;
    g.beginPath();
    g.moveTo(x - r * 0.6, y - r * 0.6);
    g.lineTo(x + r * 0.6, y + r * 0.6);
    g.moveTo(x + r * 0.6, y - r * 0.6);
    g.lineTo(x - r * 0.6, y + r * 0.6);
    g.stroke();
  } else if (t.max && t.hp < t.max && !(player && t.foe)) {
    const w = t.s * 0.8,
      v = t.hp / t.max;
    g.fillStyle = 'rgba(0,0,0,.7)';
    g.fillRect(x - w / 2, t.y + t.s - 0.13, w, 0.13);
    g.fillStyle = css.getPropertyValue(v <= 0.25 ? '--mal' : '--viva');
    g.fillRect(x - w / 2, t.y + t.s - 0.13, w * v, 0.13);
  }
  if (z > 26) {
    const f = Math.min(0.42, 15 / z);
    g.font = `600 ${f}px ${css.fontFamily}`;
    g.textAlign = 'center';
    g.textBaseline = 'top';
    g.lineWidth = f / 4;
    g.strokeStyle = 'rgba(0,0,0,.85)';
    g.fillStyle = '#fff';
    const n = [t.name, ...(t.conds || [])];
    n.forEach((s, i) => {
      g.strokeText(s, x, t.y + t.s + 0.05 + i * f * 1.15);
      g.fillText(s, x, t.y + t.s + 0.05 + i * f * 1.15);
    });
  }
  g.restore();
}
