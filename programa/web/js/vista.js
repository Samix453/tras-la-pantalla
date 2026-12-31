// Lo que ven los jugadores, y nada más: sirve a su ventana y al enlace. Lo que no esté aquí no sale.
import { get } from './nucleo.js';
import { oculta } from './lamina.js';
import { resolve } from './mapa.js';
import { fight, entries } from './mesa.js';
import { ui } from './temas.js';

const ficha = (t) => ({
  x: t.x,
  y: t.y,
  s: t.s,
  name: t.name,
  img: t.img,
  color: t.color,
  conds: t.conds,
  on: t.on,
  foe: t.foe,
  pc: !!t.pc,
  // de los enemigos solo se sabe si han caído
  ...(t.max && (t.foe ? { max: 1, hp: t.hp > 0 ? 1 : 0 } : { max: t.max, hp: t.hp })),
});
/** m es el mapa entero, para dibujarlo en este equipo: antes de mandarlo fuera se recorta (publicar.js). */
export function vista() {
  const s = get('shared', 'shared') || {},
    m = (!s.img && get('maps', s.map)) || null,
    e = fight();
  return {
    tema: ui(),
    img: s.img || null,
    black: !!s.black,
    view: s.view || null,
    auto: !!s.auto,
    roll: s.roll && { id: s.roll.id, label: s.roll.label, total: s.roll.total, crit: s.roll.crit },
    ping: s.ping && { id: s.ping.id, x: s.ping.x, y: s.ping.y },
    m,
    tokens: m
      ? resolve(m)
          .filter((t) => !t.hidden && (t.pc || !oculta(m, t)))
          .map(ficha)
      : [],
    turnos:
      s.order && e?.round
        ? entries(e)
            .filter((x) => !x.m?.hidden && (x.pc || x.vit.hp > 0))
            .map((x) => ({
              name: x.name,
              on: x.id === e.turn,
              herido: !x.pc && x.vit.hp <= x.max / 2,
            }))
        : [],
  };
}
