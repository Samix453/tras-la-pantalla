// Ventana «Sincronizar»: elegir la carpeta en la nube y ver de cuándo es lo de cada equipo.
import { h, btn, api, dialog, field, input, oops, flushAll } from './nucleo.js';

const hora = new Intl.DateTimeFormat('es', { dateStyle: 'medium', timeStyle: 'short' });
export async function sincroDialog() {
  let s;
  try {
    s = await api('sincro', { method: 'GET' });
  } catch (e) {
    return oops(e);
  }
  const caja = h('form.sincro', {
    onsubmit: (e) => {
      e.preventDefault();
      poner(s.carpeta || e.target.elements.carpeta.value);
    },
  });
  const poner = async (carpeta) => {
    const b = caja.querySelector('[type=submit]');
    b.disabled = true;
    try {
      await flushAll();
      s = await api('sincro', { body: { carpeta } });
      draw();
    } catch (e) {
      b.disabled = false;
      oops(e);
    }
  };
  const draw = () =>
    caja.replaceChildren(
      ...(s.carpeta
        ? [
            h('p', s.carpeta),
            s.error && h('p.malo', { role: 'alert' }, s.error),
            h(
              'dl',
              s.equipos.map((e) => [
                h('dt', e.nombre + (e.este ? ' (este)' : '')),
                h('dd', hora.format(e.hora * 1000)),
              ]),
            ),
          ]
        : [
            !s.propuestas.length && h('p', 'Inicia sesión en Dropbox, OneDrive o Google Drive en este equipo.'),
            field(
              'Carpeta en la nube',
              input({ name: 'carpeta', value: s.propuestas[0], required: true, list: 'nubes' }),
            ),
            h(
              'datalist',
              { id: 'nubes' },
              s.propuestas.map((value) => h('option', { value })),
            ),
          ]
      ).filter(Boolean),
      h(
        'footer',
        s.carpeta && btn('Desactivar', () => poner('')),
        h('button.btn.pri', { type: 'submit' }, s.carpeta ? 'Sincronizar ahora' : 'Activar'),
      ),
    );
  draw();
  dialog('Sincronizar', () => caja);
}
