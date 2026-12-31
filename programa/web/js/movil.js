// El móvil de un jugador: elige personaje y tiene su mapa, su ficha y sus dados.
// No cambia nada por su cuenta: se lo pide a la app del máster (pedidos.js), que manda de vuelta cómo queda.
import { S, h, btn, ib, icon, uid, clamp, dialog, toast } from './nucleo.js';
import { cabe, cartel, meters } from './lamina.js';
import { openTray, refreshLog, tirarFuera } from './dados.js';
import { sheet } from './personajes.js';

export const llave = (localStorage.llave ||= uid() + uid());
const CERCA = 34; // px por casilla
const DEDO = 22; // px: se coge la figura aunque se vea más pequeña que la yema

async function mandar(ruta, datos) {
  let r;
  try {
    r = await fetch(ruta, { method: 'POST', body: JSON.stringify({ llave, ...datos }) });
  } catch {
    throw new Error('No llega a la mesa. ¿Sigues en la misma wifi?');
  }
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'No ha funcionado');
}
const pedir = (ruta, datos) =>
  mandar(ruta, datos).then(
    () => true,
    (e) => void toast(e.message, { bad: true }),
  );
const pide = (a) => pedir('accion', a);

export function movil(cv, wake, tirada) {
  let yo = null, // su ficha
    v = { tokens: [] },
    antes = '',
    ultima,
    elige = null,
    mira = false,
    cam = null, // null: el de siempre, sin mover con los dedos
    usada = null,
    coge = null,
    pos = null, // donde ha dejado la figura, hasta que la app conteste
    espera;
  const dedos = new Map();
  tirarFuera(pide);

  // ------------------------------------------------------------- pantallas
  const hoja = h('section', { id: 'ficha', hidden: true }),
    todo = ib('centro', 'Centrar', () => encuadrar(null), { id: 'todo', hidden: true }),
    entrar = ib('persona', 'Elegir personaje', () => elegir(), { id: 'entrar', hidden: true }),
    nav = h(
      'nav',
      { id: 'barra', hidden: true, 'aria-label': 'Secciones' },
      [
        ['mapa', 'Mapa', 'mapa'],
        ['ficha', 'Ficha', 'personajes'],
        ['dados', 'Dados', 'dados'],
      ].map(([k, t, i]) => h('button', { type: 'button', 'data-k': k, onclick: () => ver(k) }, icon(i), t)),
    );
  document.body.append(hoja, todo, entrar, nav);
  let cual = 'mapa',
    grupo = [];
  function ver(k) {
    cual = k;
    hoja.hidden = k !== 'ficha';
    openTray(k === 'dados');
    for (const b of nav.children) b.setAttribute('aria-current', String(b.dataset.k === k));
  }
  function elegir() {
    if (elige) return;
    mira = false;
    elige = dialog('¿Quién eres?', (close) => [
      h(
        'div.caras-pj',
        grupo.map((c) =>
          h(
            'button',
            {
              type: 'button',
              onclick: async () => {
                if (await pedir('elegir', { pc: c.id })) close();
              },
            },
            c.img ? h('img', { src: c.img, alt: '', referrerpolicy: 'no-referrer' }) : icon('persona'),
            h('span', c.name),
          ),
        ),
      ),
      h('footer', btn('Solo mirar', close)),
    ]);
    elige.addEventListener('close', () => {
      elige = null;
      mira = true; // si ha elegido, la ficha llega enseguida
      entrar.hidden = !!yo;
    });
  }
  function ficha(f, g) {
    const nuevo = f?.id !== yo?.id;
    if (JSON.stringify(g) !== JSON.stringify(grupo)) {
      grupo = g;
      if (elige) {
        elige.addEventListener('close', elegir, { once: true });
        elige.close();
      }
    }
    yo = f;
    nav.hidden = !f;
    entrar.hidden = !!f || !grupo.length;
    if (!f) {
      antes = '';
      ver('mapa');
      if (nuevo) mira = false; // lo ha dejado, o el máster lo ha quitado
      if (grupo.length && !mira) elegir();
      return;
    }
    elige?.close();
    const { tiradas, conjuros, ...c } = f,
      [t] = tiradas,
      texto = JSON.stringify([c, conjuros]);
    S.data.rolls = [{ id: 'log', items: tiradas }];
    S.srd.spells = conjuros;
    refreshLog();
    if (texto !== antes) {
      antes = texto;
      const y = hoja.scrollTop;
      hoja.replaceChildren(
        sheet(c, { pide }),
        btn('Cambiar de personaje', () => pedir('elegir', { pc: null })),
      );
      hoja.scrollTop = nuevo ? 0 : y;
    }
    if (nuevo) ver('ficha');
    else if (t && t.id !== ultima && cual !== 'dados') tirada(t);
    ultima = t?.id;
  }

  // ------------------------------------------------------------------ mapa
  const figura = () => yo && v.tokens.find((t) => t.pc === yo.id),
    en = (e) => ({ x: (e.clientX - usada.x) / usada.z, y: (e.clientY - usada.y) / usada.z });
  function encuadrar(c) {
    cam = c;
    todo.hidden = !c;
    wake();
  }
  function soltar() {
    clearTimeout(espera);
    pos = null;
    wake();
  }
  cv.onpointerdown = (e) => {
    if (!v.m || !usada) return;
    cv.setPointerCapture(e.pointerId);
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const t = figura(),
      p = en(e),
      r = t && Math.max(t.s / 2, DEDO / usada.z);
    if (coge) soltar();
    coge = null;
    if (dedos.size === 1 && t && Math.abs(p.x - t.x - t.s / 2) <= r && Math.abs(p.y - t.y - t.s / 2) <= r)
      coge = { t, dx: p.x - t.x, dy: p.y - t.y };
  };
  const medio = () => {
    const [a, b = a] = [...dedos.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
  };
  cv.onpointermove = (e) => {
    const d = dedos.get(e.pointerId);
    if (!d || !v.m) return;
    if (coge) {
      const p = en(e),
        { t, dx, dy } = coge,
        k = t.s < 1 ? 2 : 1;
      clearTimeout(espera);
      pos = {
        x: clamp(Math.round((p.x - dx) * k) / k, 0, v.m.w - t.s),
        y: clamp(Math.round((p.y - dy) * k) / k, 0, v.m.h - t.s),
      };
      return wake();
    }
    if (!cam && dedos.size === 1 && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return; // un toque no es arrastrar
    const a = medio();
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const b = medio(),
      z = clamp((usada.z * b.d) / a.d, 4, 200),
      k = z / usada.z;
    encuadrar((usada = { z, x: b.x - (a.x - usada.x) * k, y: b.y - (a.y - usada.y) * k }));
  };
  cv.onpointerup = cv.onpointercancel = (e) => {
    dedos.delete(e.pointerId);
    if (!coge) return;
    const { t } = coge;
    coge = null;
    if (!pos || e.type === 'pointercancel' || (pos.x === t.x && pos.y === t.y) || !cabe(v.m, t, pos))
      return soltar();
    pide({ k: 'mover', ...pos }).then((ok) => ok || soltar());
    espera = setTimeout(soltar, 3000);
    wake();
  };

  return {
    ficha,
    mapa(n) {
      const marco = (x) => JSON.stringify([x.m?.w, x.m?.h, x.view, x.auto]);
      if (marco(n) !== marco(v)) encuadrar(null); // el máster lleva la vista a otro sitio
      v = n;
      const t = figura();
      if (!v.m || !t) coge = null;
      if (!coge && pos && (!t || (t.x === pos.x && t.y === pos.y))) soltar();
    },
    barra: () => nav.offsetHeight,
    encuadre(c) {
      const t = figura();
      if (cam) return (usada = cam);
      if (!t || v.view || c.z >= CERCA) return (usada = c);
      // el mapa entero no se lee en un móvil: se sigue a su figura, salvo que el máster lleve la vista
      const en = (lado, p) => lado / 2 - (p + t.s / 2) * CERCA;
      return (usada = { z: CERCA, x: en(innerWidth, t.x), y: en(innerHeight - nav.offsetHeight, t.y) });
    },
    figuras: (ts) => (pos ? ts.map((t) => (t.pc && t.pc === yo?.id ? { ...t, ...pos } : t)) : ts),
    pintar(g, z, css) {
      const t = figura();
      if (!t) return;
      const p = pos || t,
        m = t.s / 2;
      g.strokeStyle = css.getPropertyValue('--viva');
      g.lineWidth = 2.5 / z;
      g.beginPath();
      g.arc(p.x + m, p.y + m, m + 3 / z, 0, 7);
      if (coge && pos) {
        g.moveTo(t.x + m, t.y + m);
        g.lineTo(p.x + m, p.y + m);
      }
      g.stroke();
      if (coge && pos) cartel(g, css, z, String(meters(t, p)).replace('.', ',') + ' m', p.x + t.s, p.y);
    },
  };
}
