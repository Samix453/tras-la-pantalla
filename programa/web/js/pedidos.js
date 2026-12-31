// Lo que piden los jugadores desde su móvil. Aquí se decide si vale; no se da nada por bueno.
import { get, save, clamp, toast } from './nucleo.js';
import { cabe } from './lamina.js';
import { anotar } from './dados.js';
import { party, now, hit, conSave } from './personajes.js';

const HACER = {
  mover(c, p) {
    const s = get('shared', 'shared') || {},
      m = !s.img && get('maps', s.map),
      t = m && m.tokens?.find((x) => x.pc === c.id && !x.hidden);
    if (!t || !cabe(m, t, p)) return;
    Object.assign(t, { x: p.x, y: p.y });
    save('maps', m, { wait: 0 });
  },
  vida(c, { d }) {
    if (!Number.isInteger(d)) return;
    hit(now(c), c.hpMax, clamp(d, -999, 999), c.name, conSave(c));
    save('chars', c, { remote: true });
  },
  temp(c, { v }) {
    if (!Number.isInteger(v)) return;
    now(c).temp = clamp(v, 0, 999);
    save('chars', c, { remote: true });
  },
  espacio(c, { l, v }) {
    const hay = Number.isInteger(l) && c.slots?.[l - 1];
    if (!hay || !Number.isInteger(v)) return;
    now(c).used[l - 1] = clamp(v, 0, hay);
    save('chars', c, { remote: true });
  },
  tirar(c, { expr, label, con }) {
    const que = String(label || '').slice(0, 80);
    const t = anotar(
      String(expr).slice(0, 60),
      que.endsWith(c.name) ? que : [que, c.name].filter(Boolean).join(' · '),
      Math.sign(con) || 0,
      c.id,
    );
    if (!document.body.classList.contains('con-dados')) toast(`${t.label}: ${t.total}`);
  },
};
export function atender(p) {
  const c = party().find((x) => x.id === p.pc);
  if (!c || !Object.hasOwn(HACER, p.k)) return;
  try {
    HACER[p.k](c, p);
  } catch (e) {
    console.error(e); // una tirada mal escrita no para las demás
  }
}
