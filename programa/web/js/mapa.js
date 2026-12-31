// Mapa de combate: fichas, terreno, casas y muebles, niebla, dibujo, medidas y plantillas.
import {
  S,
  h,
  ib,
  btn,
  icon,
  list,
  get,
  save,
  add,
  del,
  uid,
  menu,
  ask,
  pick,
  upload,
  pickFile,
  oops,
  clamp,
  toast,
  select,
  showImage,
  dialog,
  field,
  input,
  $,
  $$,
} from './nucleo.js';
import { paint, TERR, TAM, meters, at as cellAt } from './lamina.js';
import {
  OBJETOS,
  PRESETS,
  MADERAS,
  TELAS,
  montar,
  pintar,
  enOrden,
  conContenido,
  recolocar,
} from './objetos.js';
import { entries, fight, join, state, applyHp, condMenu, saveEntry, newFight } from './mesa.js';
import { allCreatures, creature, statblock } from './criaturas.js';
import { sheet, hpEdit } from './personajes.js';
import { compartiendo, enlaceDialog } from './publicar.js';

const views = {};
let tool = 'mover',
  brush = 1,
  terr = 's',
  tpl = 'circulo',
  caja = 'Casas',
  color = '#d9604f';
/** Fichas con los datos vivos del combate o del personaje al que apuntan. */
export function resolve(m) {
  const cache = {},
    find = (t) => {
      if (t.pc) return (cache.pc ||= entries(null)).find((x) => x.id === t.pc);
      if (t.cs) {
        const e = get('enc', t.enc);
        return e && (cache[t.enc] ||= entries(e)).find((x) => x.id === t.cs);
      }
    };
  const f = fight();
  return (m.tokens || [])
    .map((t) => {
      const x = find(t);
      if ((t.pc || t.cs) && !x) return null;
      return {
        ...t,
        t,
        who: x,
        s: t.s || 1,
        name: x?.name ?? t.name ?? '',
        img: x?.img || t.img,
        hp: x?.vit.hp,
        max: x?.max,
        conds: x ? [...x.vit.conds] : [],
        foe: !!t.cs || (!x && t.foe),
        hidden: x?.m ? x.m.hidden : t.hidden,
        on: !!(f?.round && x && f.turn === x.id),
      };
    })
    .filter(Boolean);
}
const put = (s, m, x, y, v) => {
  const i = y * m.w + x;
  return s.slice(0, i) + v + s.slice(i + 1);
};
const blank = (m, c) => c.repeat(m.w * m.h);

export function view(root, id) {
  const maps = list('maps'),
    m = get('maps', id) || (!id && (get('maps', state().map) || maps[0]));
  const create = async () => {
    const v = await ask(
      'Mapa',
      [
        { k: 'name', label: 'Nombre', required: true },
        {
          k: 'kind',
          label: 'Fondo',
          type: 'select',
          options: ['Imagen', 'En blanco', 'Mazmorra al azar', 'Bosque', 'Taberna'],
        },
        { k: 'w', label: 'Casillas de ancho', type: 'number', min: 5, max: 120, value: 30 },
      ],
      'Crear',
    );
    if (!v) return;
    const w = clamp(v.w || 30, 5, 120),
      n = { name: v.name, w, h: Math.round(w * 0.7), tokens: [], draws: [] };
    try {
      if (v.kind === 'Imagen') {
        const f = await pickFile('image/*');
        if (!f) return;
        const b = await createImageBitmap(f);
        n.h = Math.max(1, Math.round((w * b.height) / b.width));
        n.img = await upload(f, 6000);
      } else if (v.kind !== 'En blanco') Object.assign(n, GEN[v.kind](n));
      location.hash = '#/mapa/' + add('maps', n).id;
    } catch (e) {
      oops(e);
    }
  };
  if (!m) {
    root.replaceChildren(h('div.vacio', btn('Crear mapa', create, { class: 'pri' }, 'mas')));
    return {};
  }
  if (state().map !== m.id) save('state', { ...state(), map: m.id }, { quiet: true });

  const cv = h('canvas', { tabindex: '0', 'aria-label': `Mapa: ${m.name}`, role: 'application' }),
    g = cv.getContext('2d');
  const opt = h('div.flota.opciones'),
    info = h('div.flota.ficha');
  const TOOLS = [
    ['mover', 'mano', 'Mover', 'V'],
    ['medir', 'regla', 'Medir', 'M'],
    ['pintar', 'pincel', 'Terreno', 'T'],
    ['objetos', 'casa', 'Casas y muebles', 'O'],
    ['niebla', 'niebla', 'Niebla', 'F'],
    ['dibujar', 'lapiz', 'Dibujar', 'L'],
    ['area', 'plantilla', 'Área', 'A'],
    ['borrar', 'borrar', 'Borrar dibujos', 'B'],
  ];
  const tools = h('div.flota.utiles', {
    role: 'toolbar',
    'aria-label': 'Herramientas',
    'aria-orientation': 'vertical',
  });
  const players = btn('Jugadores', (e) => playersMenu(e.currentTarget), {}, 'pantalla');
  const box = h(
    'div.mapa',
    cv,
    h(
      'div.flota.arriba',
      select(
        maps.map((x) => [x.id, x.name]),
        m.id,
        (v) => {
          location.hash = '#/mapa/' + v;
        },
        { 'aria-label': 'Mapa' },
      ),
      ib('mas', 'Crear mapa', create),
      btn('Ficha', (e) => tokenMenu(e.currentTarget), {}, 'personajes'),
      players,
      ib('puntos', 'Más sobre el mapa', (e) => mapMenu(e.currentTarget)),
    ),
    tools,
    opt,
    info,
  );
  root.replaceChildren(box);
  let W = 0,
    H = 0,
    css,
    cam = views[m.id],
    drag = null,
    sel = null,
    obj = null,
    meas = null,
    ghost = null,
    raf = 0,
    undo = [],
    ping = null,
    live = true,
    moveAt = null;
  const store = (now) => save('maps', m, { quiet: true, wait: now ? 0 : 250 });
  const snap = () => {
    const { tokens, draws, props, cells, seen, fog, w, h: hh } = m;
    undo.push(
      JSON.stringify({
        tokens,
        draws,
        props: props ?? [],
        cells: cells ?? null,
        seen: seen ?? null,
        fog: !!fog,
        w,
        h: hh,
      }),
    );
    if (undo.length > 60) undo.shift();
  };
  const back = () => {
    if (undo.length) {
      Object.assign(m, JSON.parse(undo.pop()));
      store();
      wake();
      drawInfo();
    }
  };
  const wake = () => {
    raf ||= requestAnimationFrame(draw);
  };
  const cartel = (z, t, x, y) => {
    const f = 17 / z;
    g.font = `700 ${f}px ${css.fontFamily}`;
    const w = g.measureText(t).width + f * 0.7;
    g.fillStyle = css.getPropertyValue('--panel');
    g.fillRect(x + f * 0.8, y - f * 1.7, w, f * 1.5);
    g.fillStyle = css.getPropertyValue('--tinta');
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText(t, x + f * 1.15, y - f * 0.92);
  };
  const metros = (n) => String(Math.round(n * 15) / 10).replace('.', ',');
  const draw = () => {
    raf = 0;
    if (!live || !W) return;
    const shared = get('shared', 'shared');
    players.classList.toggle('emitiendo', shared?.map === m.id && !shared.img);
    const ts = resolve(m);
    if (drag?.t && drag.pos) {
      const t = ts.find((x) => x.id === drag.t.id);
      if (t) Object.assign(t, drag.pos);
    }
    paint(g, m, {
      W,
      H,
      cam,
      tokens: ts,
      css,
      ready: wake,
      ghost,
      extra: (g, z) => {
        const s = ts.find((t) => t.id === sel);
        if (s) {
          g.strokeStyle = css.getPropertyValue('--tinta');
          g.lineWidth = 2 / z;
          g.setLineDash([5 / z, 4 / z]);
          g.strokeRect(s.x + 0.02, s.y + 0.02, s.s - 0.04, s.s - 0.04);
          g.setLineDash([]);
        }
        const o = elegido();
        if (o) {
          g.strokeStyle = css.getPropertyValue('--tinta');
          g.lineWidth = 2 / z;
          g.setLineDash([5 / z, 4 / z]);
          g.strokeRect(o.x, o.y, o.w, o.h);
          g.setLineDash([]);
          for (const [dx, dy] of asas(o)) {
            const k = 5 / z,
              [x, y] = [o.x + (o.w * (dx + 1)) / 2, o.y + (o.h * (dy + 1)) / 2];
            g.fillStyle = css.getPropertyValue('--viva');
            g.fillRect(x - k, y - k, 2 * k, 2 * k);
            g.strokeRect(x - k, y - k, 2 * k, 2 * k);
          }
          if (drag?.asa) cartel(z, `${metros(o.w)} × ${metros(o.h)} m`, o.x + o.w, o.y);
        }
        if (['pintar', 'niebla'].includes(tool) && moveAt && !drag?.pan) {
          const o = Math.floor(brush / 2);
          g.strokeStyle = '#fff';
          g.lineWidth = 1.5 / z;
          g.strokeRect(Math.floor(moveAt.x) - o, Math.floor(moveAt.y) - o, brush, brush);
        }
        const L =
          meas ||
          (drag?.t &&
            drag.pos && {
              a: { x: drag.from.x + 0.5, y: drag.from.y + 0.5 },
              b: { x: drag.pos.x + 0.5, y: drag.pos.y + 0.5 },
            }) ||
          (ghost?.p?.[1] && tool === 'area' && { a: ghost.p[0], b: ghost.p[1], r: true });
        if (L) {
          const d = L.r ? Math.round(Math.hypot(L.b.x - L.a.x, L.b.y - L.a.y)) * 1.5 : meters(L.a, L.b);
          if (!L.r) {
            g.strokeStyle = '#fff';
            g.lineWidth = 2.5 / z;
            g.beginPath();
            g.moveTo(L.a.x, L.a.y);
            g.lineTo(L.b.x, L.b.y);
            g.stroke();
          }
          if (d) {
            cartel(z, String(d).replace('.', ',') + ' m', L.b.x, L.b.y);
          }
        }
        if (ping) {
          const k = (performance.now() - ping.t) / 900;
          if (k < 1) {
            g.strokeStyle = css.getPropertyValue('--viva');
            g.lineWidth = 3 / z;
            g.globalAlpha = 1 - k;
            g.beginPath();
            g.arc(ping.x, ping.y, k * 2.2, 0, 7);
            g.stroke();
            g.globalAlpha = 1;
            wake();
          } else ping = null;
        }
      },
    });
  };
  const fit = () => {
    const rail = opt.hidden ? tools : opt,
      bar = box.querySelector('.arriba'),
      left = Math.min(W * .48, rail.offsetLeft + rail.offsetWidth + 10),
      top = Math.min(H * .45, bar.offsetTop + bar.offsetHeight + 10),
      z = Math.min((W - left - 12) / m.w, (H - top - 12) / m.h);
    cam = views[m.id] = {
      z, fit: true,
      x: (W + left - 12 - m.w * z) / 2,
      y: (H + top - 12 - m.h * z) / 2,
    };
    wake();
  };
  const ro = new ResizeObserver(() => {
    W = box.clientWidth;
    H = box.clientHeight;
    if (!W || !H) return;
    cv.width = W * devicePixelRatio;
    cv.height = H * devicePixelRatio;
    css = getComputedStyle(box);
    if (!cam || cam.fit) fit();
    else draw();
  });
  ro.observe(box);
  const at = (e) => {
    const r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left - cam.x) / cam.z, y: (e.clientY - r.top - cam.y) / cam.z };
  };
  const hit = (p) =>
    resolve(m)
      .reverse()
      .find((t) => p.x >= t.x && p.x < t.x + t.s && p.y >= t.y && p.y < t.y + t.s);
  // ---- casas y muebles
  const elegido = () => tool === 'objetos' && obj && (m.props || []).find((o) => o.id === obj);
  const sobre = (p) =>
    enOrden(m.props).findLast((o) => p.x >= o.x && p.x <= o.x + o.w && p.y >= o.y && p.y <= o.y + o.h);
  /** Por dónde se estira: esquinas y lados, o solo las puntas si es una tira fina. */
  const asas = (o) => {
    const X = o.w * cam.z > 34,
      Y = o.h * cam.z > 34,
      l = [];
    for (const dx of [-1, 0, 1])
      for (const dy of [-1, 0, 1])
        if ((dx || dy) && (X || Y ? (X || !dx) && (Y || !dy) : dx && dy)) l.push([dx, dy]);
    return l;
  };
  const asaEn = (o, p) =>
    asas(o)
      .map((a) => [
        a,
        Math.hypot(p.x - o.x - (o.w * (a[0] + 1)) / 2, p.y - o.y - (o.h * (a[1] + 1)) / 2) * cam.z,
      ])
      .filter((a) => a[1] < 13)
      .sort((a, b) => a[1] - b[1])[0]?.[0];
  const cuarto = (n) => Math.round(n * 4) / 4;
  const dentro = (o, x, y) => ({
    x: clamp(x, 0.5 - o.w, m.w - 0.5),
    y: clamp(y, 0.5 - o.h, m.h - 0.5),
  });
  const elegir = (id) => {
    obj = id;
    drawInfo();
    wake();
  };
  const colocar = (e) => {
    const { w, h: hh, os } = montar(e);
    let x = Math.round((W / 2 - cam.x) / cam.z - w / 2),
      y = Math.round((H / 2 - cam.y) / cam.z - hh / 2);
    while ((m.props || []).some((o) => o.k === os[0].k && o.x === x && o.y === y)) {
      x += 1;
      y += 1;
    }
    snap();
    const n = os.map((o) => ({ ...o, id: uid(), x: o.x + x, y: o.y + y }));
    (m.props ||= []).push(...n);
    store(true);
    elegir(n[0].id);
  };
  const quitarObj = () => {
    const o = elegido();
    if (!o) return;
    snap();
    const van = new Set(conContenido(m.props, o));
    m.props = m.props.filter((x) => !van.has(x));
    store(true);
    elegir(null);
  };
  const duplicarObj = () => {
    const o = elegido();
    if (!o) return;
    snap();
    const n = conContenido(m.props, o).map((x) => ({ ...x, id: uid(), x: x.x + 1, y: x.y + 1 }));
    m.props.push(...n);
    store(true);
    elegir(n[0].id);
  };
  const girarObj = () => {
    const o = elegido();
    if (!o) return;
    snap();
    const cx = o.x + o.w / 2,
      cy = o.y + o.h / 2,
      ax = cuarto(cx - o.h / 2) - (cx - o.h / 2),
      ay = cuarto(cy - o.w / 2) - (cy - o.w / 2);
    for (const c of conContenido(m.props, o)) {
      const dx = c.x + c.w / 2 - cx,
        dy = c.y + c.h / 2 - cy;
      [c.w, c.h] = [c.h, c.w];
      c.x = cx - dy - c.w / 2 + ax;
      c.y = cy + dx - c.h / 2 + ay;
      c.r = ((c.r || 0) + 1) % 4;
    }
    store(true);
    wake();
  };
  const colorObj = (o, k, title, muestras) => {
    let puesto = false;
    const pon = (v) => {
      if (!puesto) snap();
      puesto = true;
      // se busca otra vez: deshacer cambia los objetos por copias
      const x = m.props.find((y) => y.id === o.id);
      if (x) x[k] = v;
      wake();
    };
    const fin = () => {
      puesto = false;
      store(true);
    };
    const libre = h('input', {
      type: 'color',
      value: o[k] || OBJETOS[o.k][k === 'c' ? 3 : 4],
      title: title + ': otro color',
      'aria-label': title + ': otro color',
      oninput: (e) => pon(e.target.value),
      onchange: fin,
    });
    return h(
      'div.colores',
      { role: 'group', 'aria-label': title },
      muestras.map((v) =>
        h('button', {
          type: 'button',
          title,
          'aria-label': `${title} ${v}`,
          style: { background: v },
          onclick: () => {
            pon(v);
            fin();
            libre.value = v;
          },
        }),
      ),
      libre,
    );
  };
  const mini = (e) => {
    const { name, w, h: hh, os } = montar(e),
      L = 112,
      c = h('canvas', { width: L, height: L }),
      q = c.getContext('2d'),
      z = Math.min(L * 0.88, (L * 0.9) / Math.max(w, hh, 1));
    q.setTransform(z, 0, 0, z, (L - w * z) / 2, (L - hh * z) / 2);
    enOrden(os).forEach((o) => pintar(q, o));
    return h('button', { type: 'button', title: name, 'aria-label': name, onclick: () => colocar(e) }, c);
  };
  const half = (p) => ({ x: Math.round(p.x * 2) / 2, y: Math.round(p.y * 2) / 2 });

  function drawTools() {
    tools.replaceChildren(
      ...TOOLS.map(([k, ic, t, key]) =>
        h(
          'button.ib',
          {
            type: 'button',
            title: `${t} (${key})`,
            'aria-label': t,
            'aria-pressed': String(tool === k),
            onclick: () => {
              tool = k;
              meas = null;
              drawInfo();
              drawTools();
              wake();
            },
          },
          icon(ic),
        ),
      ),
      h('hr'),
      ib('deshacer', 'Deshacer', back),
      ib('centro', 'Ver todo', fit),
    );
    const seg = (cur, os, f) =>
      h(
        'div.par',
        os.map(([v, t, ic]) =>
          h(
            'button.btn',
            {
              type: 'button',
              'aria-pressed': String(cur === v),
              title: ic ? t : null,
              'aria-label': t,
              onclick: () => {
                f(v);
                drawTools();
                wake();
              },
            },
            ic ? icon(ic) : t,
          ),
        ),
      );
    const sizes = () =>
        seg(
          brush,
          [
            [1, '1'],
            [2, '2'],
            [3, '3'],
            [5, '5'],
          ],
          (v) => {
            brush = v;
          },
        ),
      cols = () =>
        h(
          'div.colores',
          ['#d9604f', '#d98a3d', '#c9a63f', '#5fa36a', '#5b93c9', '#a07cc5', '#f4f1ea', '#1a1a1a'].map((c) =>
            h('button', {
              type: 'button',
              'aria-label': 'Color ' + c,
              'aria-pressed': String(c === color),
              style: { background: c },
              onclick: () => {
                color = c;
                drawTools();
              },
            }),
          ),
        );
    const o = {
      pintar: () => [
        h(
          'div.terrenos',
          Object.entries(TERR).map(([k, [t, c]]) =>
            h(
              'button',
              {
                type: 'button',
                'aria-pressed': String(terr === k),
                onclick: () => {
                  terr = k;
                  drawTools();
                },
              },
              h('i', { style: { background: c } }),
              t,
            ),
          ),
          h(
            'button',
            {
              type: 'button',
              'aria-pressed': String(terr === ' '),
              onclick: () => {
                terr = ' ';
                drawTools();
              },
            },
            h('i'),
            'Nada',
          ),
        ),
        sizes(),
      ],
      objetos: () => [
        seg(
          caja,
          Object.keys(PRESETS).map((k) => [k, k]),
          (v) => {
            caja = v;
          },
        ),
        h('div.muestrario', PRESETS[caja].map(mini)),
      ],
      niebla: () => [
        seg(
          !!m.fog,
          [
            [false, 'Sin niebla'],
            [true, 'Con niebla'],
          ],
          (v) => {
            snap();
            m.fog = v;
            m.seen ||= blank(m, '0');
            store();
          },
        ),
        m.fog &&
          seg(
            fogMode,
            [
              [1, 'Revelar'],
              [0, 'Tapar'],
            ],
            (v) => {
              fogMode = v;
            },
          ),
        m.fog && sizes(),
        m.fog &&
          h(
            'div.par',
            btn('Revelar todo', () => {
              snap();
              m.seen = blank(m, '1');
              store();
              wake();
            }),
            btn('Tapar todo', () => {
              snap();
              m.seen = blank(m, '0');
              store();
              wake();
            }),
          ),
      ],
      dibujar: () => [
        cols(),
        btn('Texto', async () => {
          const v = await ask('Texto', [{ k: 't', label: 'Texto', required: true }]);
          if (v) {
            snap();
            (m.draws ||= []).push({
              id: uid(),
              k: 'texto',
              c: color,
              t: v.t,
              p: [{ x: (W / 2 - cam.x) / cam.z, y: (H / 2 - cam.y) / cam.z }],
            });
            store();
            wake();
          }
        }),
      ],
      area: () => [
        seg(
          tpl,
          [
            ['circulo', 'Esfera'],
            ['cono', 'Cono'],
            ['linea', 'Línea'],
            ['cubo', 'Cubo'],
          ],
          (v) => {
            tpl = v;
          },
        ),
        cols(),
      ],
      borrar: () => [
        btn(
          'Quitar todos los dibujos',
          () => {
            snap();
            m.draws = [];
            store();
            wake();
          },
          {},
          'basura',
        ),
      ],
    }[tool];
    opt.replaceChildren(...(o ? o().filter(Boolean) : []));
    opt.hidden = !o;
    if (W && H && cam?.fit) fit();
    cv.style.cursor = tool === 'mover' ? '' : 'crosshair';
  }
  function stroke(p) {
    const o = Math.floor(brush / 2),
      X = Math.floor(p.x) - o,
      Y = Math.floor(p.y) - o,
      key = tool === 'pintar' ? 'cells' : 'seen',
      v = tool === 'pintar' ? terr : String(fogMode);
    m[key] ||= blank(m, tool === 'pintar' ? ' ' : '0');
    for (let y = Y; y < Y + brush; y++)
      for (let x = X; x < X + brush; x++)
        if (cellAt(m[key], m, x, y) != null) m[key] = put(m[key], m, x, y, v);
  }
  cv.oncontextmenu = (e) => {
    e.preventDefault();
    const t = tool !== 'objetos' && hit(at(e));
    if (t) {
      sel = t.id;
      drawInfo();
      wake();
      ctx({ x: e.clientX, y: e.clientY }, t);
    }
  };
  cv.onpointerdown = (e) => {
    if (e.button === 2) return;
    cv.setPointerCapture(e.pointerId);
    const p = at(e);
    if (e.altKey) {
      ping = { ...p, t: performance.now() };
      const s = get('shared', 'shared') || { id: 'shared' };
      s.ping = { x: p.x, y: p.y, id: uid() };
      save('shared', s, { wait: 0, quiet: true });
      return wake();
    }
    if (tool === 'objetos' && e.button === 0 && !space) {
      const el = elegido(),
        asa = el && asaEn(el, p),
        o = asa ? el : sobre(p);
      if (o) {
        const van = conContenido(m.props, o).map((c) => ({ c, de: { ...c } }));
        drag = { obj: o, de: { ...o }, van, asa, p };
        return elegir(o.id);
      }
      drag = { pan: true, x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y };
      return;
    }
    const t = tool === 'mover' && e.button === 0 && hit(p);
    if (e.button === 1 || space || (tool === 'mover' && !t)) {
      drag = { pan: true, x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y };
      return;
    }
    if (t) {
      drag = { t, dx: p.x - t.x, dy: p.y - t.y, from: { x: t.x, y: t.y } };
      sel = t.id;
      drawInfo();
      return wake();
    }
    if (tool === 'medir') {
      meas = { a: half({ x: Math.floor(p.x) + 0.5, y: Math.floor(p.y) + 0.5 }), b: p };
      drag = { meas: true };
    } else if (tool === 'pintar' || (tool === 'niebla' && m.fog)) {
      snap();
      drag = { brush: true, last: p };
      stroke(p);
    } else if (tool === 'dibujar') {
      ghost = { id: uid(), k: 'libre', c: color, p: [p] };
      drag = { free: true };
    } else if (tool === 'area') {
      const a = half(p);
      ghost = { id: uid(), k: tpl, c: color, p: [a, a] };
      drag = { area: true };
    } else if (tool === 'borrar') {
      const i = (m.draws || []).findLastIndex((d) => near(d, p));
      if (i >= 0) {
        snap();
        m.draws.splice(i, 1);
        store();
      }
    }
    wake();
  };
  const near = (d, p) => {
    const [a, b] = d.p,
      D = (x, y) => Math.hypot(x.x - y.x, x.y - y.y);
    if (d.k === 'libre') return d.p.some((q) => D(q, p) < 0.5);
    if (d.k === 'texto') return p.x > a.x - 0.3 && p.x < a.x + d.t.length * 0.5 && Math.abs(p.y - a.y) < 0.7;
    if (d.k === 'linea') {
      const L = D(a, b) ** 2 || 1,
        t = clamp(((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / L, 0, 1);
      return D(p, { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) }) < 0.7;
    }
    if (d.k === 'cubo') return D(p, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }) < D(a, b) / 1.6;
    return D(p, a) <= D(a, b) + 0.2;
  };
  cv.onpointermove = (e) => {
    const p = (moveAt = at(e));
    if (!drag) {
      if (tool === 'mover') cv.style.cursor = hit(p) ? 'grab' : '';
      else if (tool === 'objetos') {
        const o = elegido(),
          a = o && asaEn(o, p);
        cv.style.cursor = a
          ? !a[0]
            ? 'ns-resize'
            : !a[1]
              ? 'ew-resize'
              : a[0] === a[1]
                ? 'nwse-resize'
                : 'nesw-resize'
          : sobre(p)
            ? 'grab'
            : '';
      } else if (tool !== 'medir') wake();
      return;
    }
    if (drag.pan) {
      cam.fit = false;
      cam.x = drag.cx + e.clientX - drag.x;
      cam.y = drag.cy + e.clientY - drag.y;
    } else if (drag.t) {
      const s = drag.t.s,
        k = s < 1 ? 0.5 : 1;
      drag.pos = {
        x: clamp(Math.round((p.x - drag.dx) / k) * k, 0, m.w - s),
        y: clamp(Math.round((p.y - drag.dy) / k) * k, 0, m.h - s),
      };
    } else if (drag.obj) {
      const { obj: o, de, van, asa } = drag,
        n = { ...de };
      if (asa) {
        const min = o.k === 'planta' ? 2 : 0.25;
        for (const [i, x, w] of [
          [0, 'x', 'w'],
          [1, 'y', 'h'],
        ]) {
          if (!asa[i]) continue;
          const borde = cuarto(de[x] + (asa[i] > 0 ? de[w] : 0) + p[x] - drag.p[x]);
          n[w] = clamp(asa[i] > 0 ? borde - de[x] : de[x] + de[w] - borde, min, 120);
          if (asa[i] < 0) n[x] = de[x] + de[w] - n[w];
        }
      } else Object.assign(n, dentro(de, cuarto(de.x + p.x - drag.p.x), cuarto(de.y + p.y - drag.p.y)));
      if (!drag.movido && ['x', 'y', 'w', 'h'].every((k) => n[k] === de[k])) return;
      if (!drag.movido) snap();
      drag.movido = true;
      for (const { c, de: d } of van)
        if (c === o) Object.assign(o, { x: n.x, y: n.y, w: n.w, h: n.h });
        else if (asa) Object.assign(c, recolocar(d, de, n));
        else Object.assign(c, { x: d.x + n.x - de.x, y: d.y + n.y - de.y });
    } else if (drag.meas) meas.b = { x: Math.floor(p.x) + 0.5, y: Math.floor(p.y) + 0.5 };
    else if (drag.brush) {
      const d = Math.max(1, Math.ceil(Math.hypot(p.x - drag.last.x, p.y - drag.last.y) * 1.5));
      for (let i = 1; i <= d; i++)
        stroke({
          x: drag.last.x + ((p.x - drag.last.x) * i) / d,
          y: drag.last.y + ((p.y - drag.last.y) * i) / d,
        });
      drag.last = p;
    } else if (drag.free) {
      const q = ghost.p.at(-1);
      if (Math.hypot(p.x - q.x, p.y - q.y) > 0.08) ghost.p.push({ x: +p.x.toFixed(2), y: +p.y.toFixed(2) });
    } else if (drag.area) {
      const a = ghost.p[0],
        r = Math.max(1, Math.round(Math.hypot(p.x - a.x, p.y - a.y))),
        n = Math.atan2(p.y - a.y, p.x - a.x);
      ghost.p[1] =
        tpl === 'cubo'
          ? { x: a.x + Math.round(p.x - a.x), y: a.y + Math.round(p.y - a.y) }
          : { x: a.x + Math.cos(n) * r, y: a.y + Math.sin(n) * r };
    }
    wake();
  };
  cv.onpointerup = cv.onpointercancel = () => {
    const d = drag;
    drag = null;
    if (!d) return;
    if (d.t && d.pos && (d.pos.x !== d.from.x || d.pos.y !== d.from.y)) {
      snap();
      Object.assign(d.t.t, d.pos);
      store(true);
    } else if (d.obj) {
      if (d.movido) store(true);
    } else if (d.brush) {
      store();
      if (tool === 'niebla') store(true);
    } else if (d.meas) {
      const q = meas;
      setTimeout(() => {
        if (meas === q) {
          meas = null;
          wake();
        }
      }, 1500);
    } else if ((d.free || d.area) && ghost) {
      if (d.free || ghost.p[0].x !== ghost.p[1].x || ghost.p[0].y !== ghost.p[1].y) {
        snap();
        (m.draws ||= []).push(ghost);
        store();
      }
      ghost = null;
    }
    if (d.pan && tool === 'objetos' && Math.abs(cam.x - d.cx) + Math.abs(cam.y - d.cy) < 3) elegir(null);
    if (d.pan && tool === 'mover' && Math.abs(cam.x - d.cx) + Math.abs(cam.y - d.cy) < 3 && sel) {
      sel = null;
      drawInfo();
    }
    wake();
  };
  cv.onpointerleave = () => {
    moveAt = null;
    wake();
  };
  cv.onwheel = (e) => {
    e.preventDefault();
    const p = at(e),
      z = clamp(cam.z * Math.exp(-e.deltaY * 0.0014), 4, 200);
    cam.x += p.x * (cam.z - z);
    cam.y += p.y * (cam.z - z);
    cam.fit = false;
    cam.z = z;
    wake();
  };
  let space = false;
  const key = (e) => {
    if (e.target.closest?.('input,textarea,select,[contenteditable=true],dialog')) return;
    if (e.key === ' ' && e.target === cv) {
      e.preventDefault();
      space = e.type === 'keydown';
      return;
    }
    if (e.type === 'keyup') return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      return back();
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const t = TOOLS.find((x) => x[3] === e.key.toUpperCase());
    if (t) {
      tool = t[0];
      drawTools();
      drawInfo();
      return wake();
    }
    const mv = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    if (tool === 'objetos') {
      const o = elegido();
      if (!o) return;
      if (e.key === 'Delete') quitarObj();
      else if (e.key === 'Escape') elegir(null);
      else if (e.key.toLowerCase() === 'r') girarObj();
      else if (mv && e.target === cv) {
        e.preventDefault();
        const n = dentro(o, o.x + mv[0] / 4, o.y + mv[1] / 4),
          dx = n.x - o.x,
          dy = n.y - o.y;
        snap();
        for (const c of conContenido(m.props, o)) {
          c.x += dx;
          c.y += dy;
        }
        store();
        wake();
      }
      return;
    }
    const k = resolve(m).find((x) => x.id === sel);
    if (!k) return;
    if (mv && e.target === cv) {
      e.preventDefault();
      snap();
      k.t.x = clamp(k.x + mv[0], 0, m.w - k.s);
      k.t.y = clamp(k.y + mv[1], 0, m.h - k.s);
      store();
      wake();
    }
    if (e.key === 'Delete') remove(k);
    if (e.key === 'Escape') {
      sel = null;
      drawInfo();
      wake();
    }
  };
  addEventListener('keydown', key);
  addEventListener('keyup', key);

  const free = (s) => {
    const c = { x: Math.floor((W / 2 - cam.x) / cam.z), y: Math.floor((H / 2 - cam.y) / cam.z) },
      ts = resolve(m);
    for (let r = 0; r < 40; r++)
      for (let dx = -r; dx <= r; dx++)
        for (let dy = -r; dy <= r; dy++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const x = c.x + dx,
            y = c.y + dy;
          if (x < 0 || y < 0 || x + s > m.w || y + s > m.h) continue;
          if (!ts.some((t) => x < t.x + t.s && x + s > t.x && y < t.y + t.s && y + s > t.y)) return { x, y };
        }
    return { x: 0, y: 0 };
  };
  const place = (o, s = 1) => {
    (m.tokens ||= []).push({ id: uid(), s, ...free(Math.max(1, s)), ...o });
    store(true);
    wake();
  };
  const onMap = (k) => (m.tokens || []).some((t) => t.pc === k || t.cs === k);
  const remove = (t) => {
    snap();
    m.tokens = m.tokens.filter((x) => x.id !== t.id);
    sel = null;
    store(true);
    drawInfo();
    wake();
  };
  const sizeOf = (c) => TAM[c?.size] || 1;
  function tokenMenu(b) {
    const e = fight(),
      pcs = entries(null).filter((x) => !onMap(x.id)),
      cs = (e?.cs || []).filter((x) => !onMap(x.id));
    const putC = (x) => place({ cs: x.id, enc: e.id }, sizeOf(creature(x.ref)));
    menu(
      b,
      [
        pcs.length > 0 && {
          label: pcs.length > 1 ? 'El grupo' : pcs[0].name,
          icon: 'personajes',
          run: () => {
            snap();
            pcs.forEach((x) => place({ pc: x.id }));
          },
        },
        cs.length > 1 && {
          label: `${e.name}: todos`,
          icon: 'bestiario',
          run: () => {
            snap();
            cs.forEach(putC);
          },
        },
        ...cs.slice(0, 12).map((x) => ({
          label: x.name,
          icon: 'enemigo',
          run: () => {
            snap();
            putC(x);
          },
        })),
        null,
        {
          label: 'Del bestiario',
          icon: 'bestiario',
          run: async () => {
            const r = await pick(
              'Criatura',
              allCreatures().map((c) => ({ ref: 'creatures:' + c.id, name: c.name, c })),
            );
            if (!r) return;
            const v = await ask(
              r.name,
              [
                { k: 'n', label: 'Cuántas', type: 'number', min: 1, max: 30, value: 1 },
                { k: 'hidden', label: 'Ocultas', type: 'checkbox' },
              ],
              'Poner',
            );
            if (!v) return;
            const E = fight() || newFight(m.name);
            snap();
            join(r.c, { n: clamp(v.n || 1, 1, 30), hidden: v.hidden, enc: E }).forEach((x) =>
              place({ cs: x.id, enc: E.id }, sizeOf(r.c)),
            );
          },
        },
        {
          label: 'Ficha suelta',
          icon: 'mas',
          run: async () => {
            const v = await ask(
              'Ficha',
              [
                { k: 'name', label: 'Nombre', required: true },
                { k: 's', label: 'Casillas', type: 'number', min: 1, max: 6, value: 1 },
              ],
              'Poner',
            );
            if (v) {
              snap();
              place({ name: v.name, color }, clamp(v.s || 1, 1, 6));
            }
          },
        },
      ].filter((x, i, l) => x !== false && !(x === null && !l.slice(0, i).some(Boolean))),
    );
  }
  function ctx(where, t) {
    const x = resolve(m).find((k) => k.id === t.id)?.who;
    menu(
      where,
      [
        x && {
          label: 'Estado',
          icon: 'mas',
          run: () =>
            condMenu(where, x, () => {
              saveEntry(get('enc', t.t.enc), x);
              drawInfo();
              wake();
            }),
        },
        !t.pc && {
          label: t.hidden ? 'Mostrar' : 'Ocultar',
          icon: t.hidden ? 'ojo' : 'ojono',
          run: () => {
            if (x) {
              x.m.hidden = !x.m.hidden;
              saveEntry(get('enc', t.t.enc), x);
            } else {
              t.t.hidden = !t.hidden;
              store(true);
            }
            drawInfo();
            wake();
          },
        },
        ...[1, 2, 3, 4]
          .filter((s) => s !== t.s)
          .map((s) => ({
            label: `${s} × ${s}`,
            icon: 'ampliar',
            run: () => {
              snap();
              t.t.s = s;
              t.t.x = clamp(t.t.x, 0, m.w - s);
              t.t.y = clamp(t.t.y, 0, m.h - s);
              store(true);
              wake();
            },
          })),
        !x && {
          label: 'Imagen',
          icon: 'imagen',
          run: async () => {
            try {
              const f = await pickFile('image/*');
              if (f) {
                t.t.img = await upload(f, 600);
                store();
                wake();
              }
            } catch (e) {
              oops(e);
            }
          },
        },
        { label: 'Quitar del mapa', icon: 'basura', bad: true, run: () => remove(t) },
      ].filter(Boolean),
    );
  }
  function drawInfo() {
    if (tool === 'objetos') {
      const o = elegido();
      info.hidden = !o;
      if (!o) return info.replaceChildren();
      const [, , , c, t, que] = OBJETOS[o.k];
      return info.replaceChildren(
        ...[
          c && colorObj(o, 'c', 'Madera', MADERAS),
          t && colorObj(o, 't', que, TELAS),
          ib('girar', 'Girar (R)', girarObj),
          ib('copiar', 'Duplicar', duplicarObj),
          ib('basura', 'Quitar (Supr)', quitarObj),
        ].filter(Boolean),
      );
    }
    const t = sel && resolve(m).find((x) => x.id === sel);
    info.hidden = !t;
    if (!t) return info.replaceChildren();
    const x = t.who,
      e = t.t.enc && get('enc', t.t.enc);
    info.replaceChildren(
      ...[
        h('b', t.name),
        x &&
          hpEdit(
            () => x.vit,
            x.max,
            (d) => {
              applyHp(e, x, d);
              drawInfo();
              wake();
            },
            (v) => {
              x.vit.temp = v;
              saveEntry(e, x);
              drawInfo();
            },
          ),
        x &&
          ib('reglas', 'Ver ficha', () =>
            dialog(
              x.name,
              () => (x.pc ? sheet(x.pc) : creature(x.m.ref) ? statblock(creature(x.m.ref)) : null),
              { wide: true },
            ),
          ),
        ib('puntos', 'Más', (ev) => {
          const r = ev.currentTarget.getBoundingClientRect();
          ctx({ x: r.left, y: r.top - 8 }, t);
        }),
      ].filter(Boolean),
    );
  }
  const share = (p) => {
    save('shared', { ...(get('shared', 'shared') || { id: 'shared' }), ...p }, { wait: 0 });
    wake();
  };
  function playersMenu(b) {
    const s = get('shared', 'shared') || {},
      primero = () => !s.map && !s.img && !s.black && share({ map: m.id, view: null, auto: false });
    menu(b, [
      {
        label: 'Abrir su pantalla',
        icon: 'pantalla',
        run: () => {
          primero();
          window.open('/jugadores#' + S.c, 'jugadores', 'width=1100,height=750');
        },
      },
      {
        label: 'Enlace para móviles',
        icon: 'enlace',
        on: compartiendo(),
        run: () => {
          primero();
          enlaceDialog();
        },
      },
      null,
      {
        label: 'Enseñar este mapa',
        icon: 'mapa',
        on: s.map === m.id && !s.img && !s.auto && !s.view,
        run: () => share({ map: m.id, img: null, view: null, auto: false, black: false }),
      },
      {
        label: 'Encuadrar zona revelada',
        icon: 'niebla',
        on: s.map === m.id && !s.img && s.auto,
        run: () => share({ map: m.id, img: null, view: null, auto: true, black: false }),
      },
      {
        label: 'Llevar aquí su vista',
        icon: 'centro',
        on: s.map === m.id && !s.img && !!s.view,
        run: () =>
          share({
            auto: false,
            black: false,
            map: m.id,
            img: null,
            view: { x: (W / 2 - cam.x) / cam.z, y: (H / 2 - cam.y) / cam.z, w: W / cam.z, h: H / cam.z },
          }),
      },
      {
        label: 'Enseñar una imagen',
        icon: 'imagen',
        run: async () => {
          try {
            const f = await pickFile('image/*');
            if (f) share({ img: await upload(f), black: false });
          } catch (e) {
            oops(e);
          }
        },
      },
      {
        label: s.order ? 'Quitar turnos' : 'Enseñar turnos',
        icon: 'reglas',
        on: !!s.order,
        run: () => share({ order: !s.order }),
      },
      {
        label: 'Pantalla de espera',
        icon: 'pantalla',
        on: s.img === '/horizonte.png',
        run: () => share({ img: '/horizonte.png', black: false }),
      },
      { label: 'Dejar en negro', icon: 'ojono', run: () => share({ map: null, img: null, black: true, order: false }) },
    ]);
  }
  function mapMenu(b) {
    menu(b, [
      {
        label: 'Ajustes',
        icon: 'editar',
        run: async () => {
          const v = await ask(m.name, [
            { k: 'name', label: 'Nombre', value: m.name, required: true },
            { k: 'w', label: 'Casillas de ancho', type: 'number', min: 5, max: 120, value: m.w },
            ...(m.img
              ? []
              : [{ k: 'h', label: 'Casillas de alto', type: 'number', min: 5, max: 120, value: m.h }]),
            { k: 'grid', label: 'Cuadrícula', type: 'checkbox', value: m.grid !== false },
          ]);
          if (!v) return;
          snap();
          const w = clamp(v.w || m.w, 5, 120),
            hh = m.img ? Math.max(1, Math.round((m.h * w) / m.w)) : clamp(v.h || m.h, 5, 120);
          if (w !== m.w || hh !== m.h) {
            const re = (s, c) =>
              s &&
              Array.from({ length: hh }, (_, y) =>
                Array.from(
                  { length: w },
                  (_, x) =>
                    (m.img
                      ? cellAt(s, m, Math.floor((x * m.w) / w), Math.floor((y * m.h) / hh))
                      : cellAt(s, m, x, y)) ?? c,
                ).join(''),
              ).join('');
            m.cells = re(m.cells, ' ');
            m.seen = re(m.seen, '0');
            if (m.img) {
              const k = w / m.w;
              for (const o of m.props || []) for (const q of ['x', 'y', 'w', 'h']) o[q] *= k;
              for (const p of [...(m.tokens || []), ...(m.draws || []).flatMap((d) => d.p)]) {
                p.x *= k;
                p.y *= k;
              }
              m.tokens?.forEach((t) => {
                t.x = Math.round(t.x);
                t.y = Math.round(t.y);
              });
            }
            m.w = w;
            m.h = hh;
            m.tokens?.forEach((t) => {
              t.x = clamp(t.x, 0, w - (t.s || 1));
              t.y = clamp(t.y, 0, hh - (t.s || 1));
            });
          }
          m.name = v.name;
          m.grid = v.grid;
          store(true);
          view2();
        },
      },
      {
        label: m.img ? 'Cambiar imagen' : 'Poner imagen',
        icon: 'imagen',
        run: async () => {
          try {
            const f = await pickFile('image/*');
            if (f) {
              snap();
              m.img = await upload(f, 6000);
              store(true);
              wake();
            }
          } catch (e) {
            oops(e);
          }
        },
      },
      { label: 'Guardar como imagen', icon: 'bajarA', run: shot },
      {
        label: 'Duplicar',
        icon: 'copiar',
        run: () => {
          const { id: _, ...x } = structuredClone(m);
          location.hash = '#/mapa/' + add('maps', { ...x, name: m.name + ' (copia)' }).id;
        },
      },
      {
        label: 'Quitar fichas',
        icon: 'x',
        run: () => {
          snap();
          m.tokens = [];
          store(true);
          wake();
        },
      },
      {
        label: 'Borrar',
        icon: 'basura',
        bad: true,
        run: () => {
          del('maps', m.id);
          location.hash = '#/mapa';
        },
      },
    ]);
  }
  const view2 = () => {
    destroy();
    current = view(root, m.id);
  };
  function shot() {
    const c = h('canvas'),
      z = Math.min(70, 8000 / Math.max(m.w, m.h));
    c.width = m.w * z;
    c.height = m.h * z;
    const G = c.getContext('2d'),
      d = devicePixelRatio;
    paint(
      G,
      { ...m, fog: false },
      {
        W: c.width / d,
        H: c.height / d,
        cam: { x: 0, y: 0, z: z / d },
        tokens: [],
        css: css || getComputedStyle(box),
        ready: () => {},
      },
    );
    c.toBlob((b) => {
      const a = h('a', { href: URL.createObjectURL(b), download: m.name + '.png' });
      a.click();
    });
  }
  const destroy = () => {
    live = false;
    ro.disconnect();
    removeEventListener('keydown', key);
    removeEventListener('keyup', key);
    cancelAnimationFrame(raf);
  };
  let current = null;
  drawTools();
  drawInfo();
  return {
    refresh: (c, i, remote) => {
      if (current) return current.refresh(c, i, remote);
      if (c === 'maps' && (remote || !get('maps', m.id))) {
        destroy();
        current = view(root, get('maps', m.id) ? m.id : undefined);
        return;
      }
      if (['enc', 'chars', 'maps', 'state'].includes(c) && !drag) {
        wake();
        if (!info.contains(document.activeElement)) drawInfo();
      }
    },
    destroy: () => (current ? current.destroy?.() : destroy()),
  };
}
let fogMode = 1;

const rnd = (n) => Math.floor(Math.random() * n);
const GEN = {
  'Mazmorra al azar': ({ w, h: H }) => {
    const c = Array.from({ length: H }, () => Array(w).fill(' ')),
      rooms = [];
    for (let k = 0; k < 400 && rooms.length < Math.max(4, (w * H) / 75); k++) {
      const a = 4 + rnd(5),
        b = 4 + rnd(4),
        x = 1 + rnd(w - a - 2),
        y = 1 + rnd(H - b - 2);
      if (
        a + 2 > w ||
        b + 2 > H ||
        rooms.some((r) => x < r.x + r.a + 2 && x + a + 2 > r.x && y < r.y + r.b + 2 && y + b + 2 > r.y)
      )
        continue;
      rooms.push({ x, y, a, b });
    }
    rooms.sort((p, q) => p.x + p.y - q.x - q.y);
    for (const r of rooms)
      for (let y = r.y; y < r.y + r.b; y++) for (let x = r.x; x < r.x + r.a; x++) c[y][x] = 's';
    const mid = (r) => [r.x + (r.a >> 1), r.y + (r.b >> 1)],
      dig = (p, q) => {
        let [x, y] = mid(p);
        const [X, Y] = mid(q),
          hz = Math.random() < 0.5;
        const go = (dx, dy) => {
          x += dx;
          y += dy;
          if (c[y][x] === ' ') c[y][x] = 't';
        };
        const hx = () => {
            while (x !== X) go(Math.sign(X - x), 0);
          },
          vy = () => {
            while (y !== Y) go(0, Math.sign(Y - y));
          };
        hz ? (hx(), vy()) : (vy(), hx());
      };
    rooms.forEach((r, i) => i && dig(rooms[i - 1], r));
    if (rooms.length > 4) dig(rooms[0], rooms[rooms.length >> 1]);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < w; x++)
        if (
          c[y][x] === ' ' &&
          [-1, 0, 1].some((j) => [-1, 0, 1].some((i) => /[stp]/.test(c[y + j]?.[x + i] || '')))
        )
          c[y][x] = 'x';
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < w - 1; x++)
        if (
          c[y][x] === 't' &&
          ((c[y - 1][x] === 'x' && c[y + 1][x] === 'x' && (c[y][x - 1] === 's' || c[y][x + 1] === 's')) ||
            (c[y][x - 1] === 'x' && c[y][x + 1] === 'x' && (c[y - 1][x] === 's' || c[y + 1][x] === 's')))
        )
          c[y][x] = 'p';
    const cells = c.map((r) => r.join('')).join('');
    return { cells, fog: true, seen: '0'.repeat(w * H) };
  },
  Bosque: ({ w, h: H }) => {
    const s = rnd(999),
      n = (x, y) => Math.sin((x + s) * 0.35) + Math.sin((y - s) * 0.42 + x * 0.15) + Math.random() * 0.9;
    let y0 = H / 2;
    const path = Array.from({ length: w }, () => (y0 = clamp(y0 + (Math.random() - 0.5) * 1.6, 2, H - 3)));
    return {
      cells: Array.from({ length: H }, (_, y) =>
        Array.from({ length: w }, (_, x) =>
          Math.abs(y - path[x]) < 1.1 ? 't' : n(x, y) > 1.15 ? 'b' : 'g',
        ).join(''),
      ).join(''),
    };
  },
  Taberna: ({ w, h: H }) => ({
    cells: Array.from({ length: H }, (_, y) =>
      Array.from({ length: w }, (_, x) => {
        const a = x === 0 || y === 0 || x === w - 1 || y === H - 1;
        if (a) return y === H - 1 && x === w >> 1 ? 'p' : 'x';
        const k = Math.floor(w * 0.68);
        if (x === k) return y === H >> 1 ? 'p' : 'x';
        return x > k ? 's' : 'm';
      }).join(''),
    ).join(''),
    draws: [
      { id: 'barra', k: 'texto', c: '#f4f1ea', t: 'Barra', p: [{ x: 2, y: 2 }], g: 0.9 },
      {
        id: 'cocina',
        k: 'texto',
        c: '#f4f1ea',
        t: 'Cocina',
        p: [{ x: Math.floor(w * 0.68) + 2, y: 2 }],
        g: 0.9,
      },
    ],
  }),
};
