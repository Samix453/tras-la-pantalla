// Ventana «Copias»: devolver una partida a como estaba, también si se borró.
import { h, btn, api, confirm, dialog, oops, toast, flushAll } from './nucleo.js';

const hora = new Intl.DateTimeFormat('es', { dateStyle: 'medium', timeStyle: 'short' });
export async function copiasDialog() {
  let copias;
  try {
    copias = await api('copias', { method: 'GET' });
  } catch (e) {
    return oops(e);
  }
  dialog('Copias', (close) => {
    const volver = async (x, p) => {
      const cuando = hora.format(x.hora * 1000);
      if (!(await confirm(`¿Dejar «${p.name}» como estaba el ${cuando}?`, 'Volver a esa copia'))) return;
      try {
        await flushAll();
        await api('copias', { body: { archivo: x.archivo, id: p.id } });
        close();
        toast(`${p.name}: ${cuando}`);
      } catch (e) {
        oops(e);
      }
    };
    return copias.length
      ? h(
          'dl.copias',
          copias.map((x) => [
            h('dt', hora.format(x.hora * 1000), x.motivo !== 'partidas' && h('small', x.motivo)),
            h(
              'dd',
              x.partidas.map((p) => btn(p.name, () => volver(x, p))),
            ),
          ]),
        )
      : h('p', 'Aún no hay ninguna.');
  });
}
