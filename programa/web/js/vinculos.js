// Vínculos de un elemento: los puestos a mano y quién lo menciona. Lo que él menciona ya está en su texto.
import { h, ib, btn, edges, deref, hrefOf, addLink, del, get, save, ask, menu } from './nucleo.js';
export function ties(ref, redraw) {
  const mine = edges().filter((e) => e.b === ref || (e.a === ref && e.id));
  return h(
    'div.lazos',
    mine.map((e) => {
      const o = e.a === ref ? e.b : e.a;
      return h(
        'span.lazo',
        h('a', { href: hrefOf(o) }, deref(o).name || 'Sin nombre'),
        e.label && h('small', e.label),
        e.id &&
          ib('puntos', 'Cambiar vínculo', (ev) =>
            menu(ev.currentTarget, [
              {
                label: 'Editar',
                icon: 'editar',
                run: async () => {
                  const l = get('links', e.id),
                    v = await ask('Vínculo', [
                      { k: 'label', label: 'Relación', value: l.label, list: 'relaciones' },
                    ]);
                  if (v) {
                    save('links', { ...l, label: v.label });
                    redraw?.();
                  }
                },
              },
              {
                label: 'Quitar',
                icon: 'basura',
                bad: true,
                run: () => {
                  del('links', e.id, { undo: false });
                  redraw?.();
                },
              },
            ]),
          ),
      );
    }),
    btn(
      'Vincular',
      async () => {
        await addLink(ref);
        redraw?.();
      },
      {},
      'enlace',
    ),
  );
}
