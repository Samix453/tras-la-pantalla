// Conexiones: grafo de fuerzas sobre canvas.
import {
  S,
  h,
  ib,
  btn,
  icon,
  list,
  edges,
  everything,
  deref,
  kindOf,
  hrefOf,
  add,
  ask,
  search,
  clamp,
  menu,
  norm,
  del,
  addLink,
  get,
  save,
  $,
} from './nucleo.js';

const pos = {}; // recuerda la forma mientras la app está abierta
let hidden = new Set(),
  linking = false;
const HUE = {
  Personaje: 0,
  PNJ: 1,
  Lugar: 2,
  Facción: 3,
  Misión: 4,
  Objeto: 5,
  Arsenal: 5,
  Dios: 6,
  Suceso: 7,
  Secreto: 8,
  Sesión: 7,
  Documento: 9,
  Hoja: 9,
  Mapa: 2,
  Criatura: 10,
  Conjuro: 6,
};
export const color = (k) =>
  `hsl(${[162, 38, 205, 8, 95, 48, 275, 185, 330, 220, 0][HUE[k] ?? 9]} ${k === 'Documento' || k === 'Hoja' ? 12 : 48}% var(--nodo, 62%))`;

export function view(root) {
  const cv = h('canvas', { 'aria-label': 'Mapa de conexiones', role: 'img', tabindex: '0' }),
    g = cv.getContext('2d');
  const chips = h('div.leyenda'),
    q = h('input', { type: 'search', placeholder: 'Buscar', 'aria-label': 'Buscar en las conexiones' });
  const box = h(
    'div.grafo',
    cv,
    h(
      'div.flota.arriba',
      q,
      h(
        'button.btn',
        {
          type: 'button',
          'aria-pressed': String(linking),
          onclick: (e) => {
            linking = !linking;
            e.currentTarget.setAttribute('aria-pressed', linking);
            cv.classList.toggle('une', linking);
          },
        },
        icon('enlace'),
        'Vincular',
      ),
      ib('centro', 'Ver todo', () => fit()),
    ),
    chips,
  );
  root.replaceChildren(box);
  cv.classList.toggle('une', linking);
  let N = [],
    E = [],
    cam = { x: 0, y: 0, z: 1 },
    hover = null,
    drag = null,
    heat = 1,
    raf = 0,
    W = 0,
    H = 0,
    alive = true,
    css,
    fitted = false;

  const load = () => {
    const es = edges(),
      refs = new Set(es.flatMap((e) => [e.a, e.b]));
    const all = everything(false)
      .filter((x) => (!x.ref.startsWith('items:') && !x.ref.startsWith('creatures:')) || refs.has(x.ref))
      .map((x) => x.ref);
    refs.forEach((r) => all.includes(r) || all.push(r));
    const kinds = [...new Set(all.map(kindOf))];
    chips.replaceChildren(
      ...kinds.map((k) =>
        h(
          'button',
          {
            type: 'button',
            'aria-pressed': String(!hidden.has(k)),
            style: { '--c': color(k) },
            onclick: () => {
              hidden.has(k) ? hidden.delete(k) : hidden.add(k);
              load();
            },
          },
          k,
        ),
      ),
    );
    N = all
      .filter((r) => !hidden.has(kindOf(r)))
      .map((r, i) => {
        const p = (pos[r] ||= {
          x: Math.cos(i * 2.4) * 40 * Math.sqrt(i + 1),
          y: Math.sin(i * 2.4) * 40 * Math.sqrt(i + 1),
        });
        return Object.assign(p, {
          r,
          name: deref(r).name || 'Sin nombre',
          kind: kindOf(r),
          vx: 0,
          vy: 0,
          d: 0,
          to: new Set(),
        });
      });
    const by = new Map(N.map((n) => [n.r, n]));
    E = es
      .map((e) => ({ s: by.get(e.a), t: by.get(e.b), label: e.label, id: e.id }))
      .filter((e) => e.s && e.t);
    E.forEach((e) => {
      e.s.d++;
      e.t.d++;
      e.s.to.add(e.t);
      e.t.to.add(e.s);
    });
    heat = fitted ? 0.5 : 1;
    if (!fitted && N.length < 300) {
      for (let i = 0; i < 220; i++) step();
      fitted = true;
      fit();
    }
    wake();
  };
  const step = () => {
    for (let i = 0; i < N.length; i++)
      for (let j = i + 1; j < N.length; j++) {
        const a = N[i],
          b = N[j];
        let dx = a.x - b.x || 0.1,
          dy = a.y - b.y || 0.1;
        const d2 = Math.max(60, dx * dx + dy * dy);
        if (d2 > 250000) continue;
        const f = (21000 / d2 / Math.sqrt(d2)) * heat;
        a.vx += dx * f;
        a.vy += dy * f;
        b.vx -= dx * f;
        b.vy -= dy * f;
      }
    for (const e of E) {
      const dx = e.t.x - e.s.x,
        dy = e.t.y - e.s.y,
        d = Math.hypot(dx, dy) || 1,
        f = ((d - 165) / d) * 0.045 * heat;
      e.s.vx += dx * f;
      e.s.vy += dy * f;
      e.t.vx -= dx * f;
      e.t.vy -= dy * f;
    }
    for (const n of N) {
      n.vx -= n.x * 0.004 * heat;
      n.vy -= n.y * 0.004 * heat;
      if (n !== drag?.n || linking) {
        n.x += clamp(n.vx, -30, 30);
        n.y += clamp(n.vy, -30, 30);
      }
      n.vx *= 0.82;
      n.vy *= 0.82;
    }
    heat *= 0.985;
  };
  const rad = (n) => 7 + Math.sqrt(n.d) * 3.2;
  const draw = () => {
    if (!alive || !css) return;
    const dpr = devicePixelRatio;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    g.translate(W / 2 + cam.x, H / 2 + cam.y);
    g.scale(cam.z, cam.z);
    const s = norm(q.value.trim()),
      f = hover || drag?.n,
      near = (n) => (!f || n === f || f.to.has(n)) && (!s || norm(n.name).includes(s));
    const fs = parseFloat(css.fontSize) * 0.82;
    g.textAlign = 'center';
    for (const e of E) {
      const on = f && (e.s === f || e.t === f);
      g.globalAlpha = on ? 1 : f || s ? 0.12 : 0.5;
      g.strokeStyle = on ? css.getPropertyValue('--viva') : css.getPropertyValue('--tinta2');
      g.lineWidth = (e.label ? 1.6 : 0.9) / Math.sqrt(cam.z);
      if (!e.label) g.setLineDash([4, 4]);
      g.beginPath();
      g.moveTo(e.s.x, e.s.y);
      g.lineTo(e.t.x, e.t.y);
      g.stroke();
      g.setLineDash([]);
      if (e.label && (on || (!f && cam.z > 1.05))) {
        g.globalAlpha = on ? 1 : 0.8;
        g.font = `${(fs * 0.85) / cam.z}px ${css.fontFamily}`;
        const x = (e.s.x + e.t.x) / 2,
          y = (e.s.y + e.t.y) / 2,
          w = g.measureText(e.label).width;
        g.fillStyle = css.getPropertyValue('--fondo');
        g.fillRect(x - w / 2 - 3 / cam.z, y - (fs / cam.z) * 0.8, w + 6 / cam.z, (fs * 1.15) / cam.z);
        g.fillStyle = css.getPropertyValue('--tinta');
        g.fillText(e.label, x, y);
      }
    }
    for (const n of N) {
      g.globalAlpha = near(n) ? 1 : 0.18;
      g.fillStyle = n.fill ||= getComputedStyle(((probe.style.color = color(n.kind)), probe)).color;
      g.beginPath();
      g.arc(n.x, n.y, rad(n), 0, 7);
      g.fill();
      if (n === f) {
        g.lineWidth = 2 / cam.z;
        g.strokeStyle = css.getPropertyValue('--tinta');
        g.stroke();
      }
    }
    for (const n of N) {
      const big = n.d > 2 || cam.z > 0.7 || (f && near(n)) || (s && near(n));
      if (!big) continue;
      g.globalAlpha = near(n) ? 1 : 0.15;
      g.font = `${n === f ? '700 ' : ''}${fs / Math.min(1.4, Math.max(cam.z, 0.6))}px ${css.fontFamily}`;
      g.lineWidth = 4 / cam.z;
      g.strokeStyle = css.getPropertyValue('--fondo');
      g.fillStyle = css.getPropertyValue('--tinta');
      const y = n.y + rad(n) + (fs * 1.05) / Math.max(cam.z, 0.6);
      g.strokeText(n.name, n.x, y);
      g.fillText(n.name, n.x, y);
    }
    if (drag?.n && linking && drag.p) {
      g.globalAlpha = 1;
      g.strokeStyle = css.getPropertyValue('--viva');
      g.lineWidth = 2 / cam.z;
      g.beginPath();
      g.moveTo(drag.n.x, drag.n.y);
      g.lineTo(drag.p.x, drag.p.y);
      g.stroke();
    }
    g.globalAlpha = 1;
  };
  const probe = h('i', { hidden: true });
  box.append(probe);
  const loop = () => {
    raf = 0;
    if (!alive) return;
    if (heat > 0.02) {
      step();
      if (!fitted && heat < 0.3) {
        fitted = true;
        fit();
      }
    }
    draw();
    if (heat > 0.02) raf = requestAnimationFrame(loop);
  };
  const wake = () => {
    if (!raf) raf = requestAnimationFrame(loop);
  };
  const fit = () => {
    if (!N.length || !W) return void (fitted = false);
    const xs = N.map((n) => n.x),
      ys = N.map((n) => n.y),
      x0 = Math.min(...xs),
      x1 = Math.max(...xs),
      y0 = Math.min(...ys),
      y1 = Math.max(...ys);
    cam.z = clamp(Math.min(W / (x1 - x0 + 220), H / (y1 - y0 + 200)), 0.15, 1.6);
    cam.x = (-(x0 + x1) / 2) * cam.z;
    cam.y = (-(y0 + y1) / 2) * cam.z;
    wake();
  };
  const ro = new ResizeObserver(() => {
    W = box.clientWidth;
    H = box.clientHeight;
    cv.width = W * devicePixelRatio;
    cv.height = H * devicePixelRatio;
    css = getComputedStyle(box);
    fit();
    draw();
  });
  ro.observe(box);
  const at = (e) => {
    const r = cv.getBoundingClientRect();
    return {
      x: (e.clientX - r.left - W / 2 - cam.x) / cam.z,
      y: (e.clientY - r.top - H / 2 - cam.y) / cam.z,
    };
  };
  const hit = (p) => [...N].reverse().find((n) => Math.hypot(n.x - p.x, n.y - p.y) < rad(n) + 5 / cam.z);
  cv.onpointerdown = (e) => {
    if (e.button === 2) return;
    cv.setPointerCapture(e.pointerId);
    const p = at(e);
    drag = { n: hit(p), x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, moved: false };
  };
  cv.onpointermove = (e) => {
    const p = at(e);
    if (!drag) {
      const n = hit(p);
      if (n !== hover) {
        hover = n;
        cv.style.cursor = n ? 'pointer' : '';
        wake();
      }
      return;
    }
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4) drag.moved = true;
    if (!drag.moved) return;
    if (drag.n && linking) drag.p = p;
    else if (drag.n) {
      drag.n.x = p.x;
      drag.n.y = p.y;
      heat = Math.max(heat, 0.3);
    } else {
      cam.x = drag.cx + e.clientX - drag.x;
      cam.y = drag.cy + e.clientY - drag.y;
    }
    wake();
  };
  cv.onpointerup = async (e) => {
    const d = drag;
    drag = null;
    wake();
    if (!d) return;
    if (!d.moved) {
      if (d.n) location.hash = hrefOf(d.n.r);
      return;
    }
    const t = d.n && linking && hit(at(e));
    if (t && t !== d.n) {
      const v = await ask(
        `${d.n.name} y ${t.name}`,
        [{ k: 'label', label: 'Relación', list: 'relaciones' }],
        'Vincular',
      );
      if (v) add('links', { a: d.n.r, b: t.r, label: v.label });
    }
  };
  cv.oncontextmenu = (e) => {
    e.preventDefault();
    const n = hit(at(e));
    if (!n) return;
    menu({ x: e.clientX, y: e.clientY }, [
      {
        label: 'Abrir',
        icon: 'der',
        run: () => {
          location.hash = hrefOf(n.r);
        },
      },
      { label: 'Vincular', icon: 'enlace', run: () => addLink(n.r) },
      ...E.filter((x) => x.id && (x.s === n || x.t === n)).map((x) => ({
        label: `Quitar: ${x.label || 'vínculo'} (${(x.s === n ? x.t : x.s).name})`,
        icon: 'basura',
        bad: true,
        run: () => del('links', x.id),
      })),
    ]);
  };
  cv.onwheel = (e) => {
    e.preventDefault();
    const p = at(e),
      z = clamp(cam.z * Math.exp(-e.deltaY * 0.0015), 0.12, 4);
    cam.x += p.x * (cam.z - z);
    cam.y += p.y * (cam.z - z);
    cam.z = z;
    wake();
  };
  q.oninput = () => wake();
  q.onkeydown = (e) => {
    if (e.key === 'Enter') {
      const n = N.find((x) => norm(x.name).includes(norm(q.value.trim())));
      if (n) {
        cam.z = 1.3;
        cam.x = -n.x * cam.z;
        cam.y = -n.y * cam.z;
        hover = n;
        wake();
      }
    }
  };
  load();
  return {
    refresh: () => load(),
    destroy: () => {
      alive = false;
      ro.disconnect();
      cancelAnimationFrame(raf);
    },
  };
}
