// Avisos, diálogos, menús, campos y archivos.
import { $, $$, clamp, h } from './basico.js';
import { icon, ib, btn } from './iconos.js';
import { api } from './datos.js';

export function toast(text, { action, run, stay, bad } = {}) {
  let tray = $('#avisos');
  if (!tray) document.body.append((tray = h('div', { id: 'avisos', role: 'status', 'aria-live': 'polite' })));
  const t = h(
    'div.aviso',
    { class: bad ? 'malo' : '' },
    text,
    action &&
      h(
        'button.btn',
        {
          type: 'button',
          onclick: () => {
            t.remove();
            run();
          },
        },
        action,
      ),
  );
  tray.append(t);
  if (!stay) setTimeout(() => t.remove(), action ? 7000 : 4000);
  return t;
}
export const oops = (e) => {
  console.error(e);
  toast(e.message || 'No ha funcionado', { bad: true });
};

/** Diálogo modal. body(close) devuelve los nodos. */
export function dialog(title, body, { wide } = {}) {
  const d = h('dialog', { class: wide ? 'ancho' : '', 'aria-label': title });
  const close = () => {
    d.close();
  };
  d.addEventListener('close', () => d.remove());
  d.addEventListener('mousedown', (e) => {
    if (e.target === d) close();
  });
  d.append(h('div.dlg', h('header', h('h2', title), ib('x', 'Cerrar', close)), body(close)));
  document.body.append(d);
  d.showModal();
  ($('[autofocus]', d) || $('input:not([type=file]),textarea', d))?.focus();
  return d;
}
/** Pide uno o varios campos. fields: [{k, label, type, value, options, ph}] */
export function ask(title, fields, okLabel = 'Guardar') {
  return new Promise((done) => {
    let out = null;
    const d = dialog(title, (close) =>
      h(
        'form',
        {
          onsubmit: (e) => {
            e.preventDefault();
            out = Object.fromEntries(
              fields.map((f, i) => {
                const el = e.target.elements['f' + i];
                return [
                  f.k,
                  f.type === 'number'
                    ? el.value === ''
                      ? null
                      : +el.value
                    : f.type === 'checkbox'
                      ? el.checked
                      : el.value.trim(),
                ];
              }),
            );
            close();
          },
        },
        fields.map((f, i) => field(f.label, input({ ...f, name: 'f' + i }))),
        h('footer', h('button.btn.pri', { type: 'submit' }, okLabel)),
      ),
    );
    d.addEventListener('close', () => done(out));
  });
}
export function input(f) {
  const a = { name: f.name, value: f.value ?? '', placeholder: f.ph, required: f.required, list: f.list };
  if (f.oninput)
    a.oninput = (e) =>
      f.oninput(
        f.type === 'number' ? (e.target.value === '' ? null : +e.target.value) : e.target.value,
        e.target,
      );
  if (f.type === 'textarea') return h('textarea', { rows: f.rows || 4, ...a });
  if (f.type === 'select') return select(f.options, f.value, f.oninput, { name: f.name });
  if (f.type === 'checkbox') return h('input', { type: 'checkbox', name: f.name, checked: !!f.value });
  return h('input', {
    type: f.type || 'text',
    min: f.min,
    max: f.max,
    step: f.step,
    autocomplete: 'off',
    ...a,
  });
}
export const field = (label, el, cls = '') => h('label.campo', { class: cls }, h('span', label), el);
export function select(options, value, oninput, attrs = {}) {
  return h(
    'select',
    { ...attrs, onchange: oninput && ((e) => oninput(e.target.value, e.target)) },
    options.map((o) => {
      const [v, t] = Array.isArray(o) ? o : [o, o];
      return h('option', { value: v, selected: String(v) === String(value ?? '') }, t);
    }),
  );
}
export function confirm(title, okLabel) {
  return new Promise((done) => {
    let ok = false;
    const d = dialog(title, (close) =>
      h(
        'footer',
        btn('Cancelar', close),
        h(
          'button.btn.mal',
          {
            type: 'button',
            onclick: () => {
              ok = true;
              close();
            },
          },
          okLabel,
        ),
      ),
    );
    d.addEventListener('close', () => done(ok));
  });
}

let openMenu = null;
/** items: [{label, icon, run, bad, on}] | null (separador) | nodo */
export function menu(at, items) {
  openMenu?.();
  const m = h(
    'div.menu',
    { role: 'menu' },
    items
      .filter((x) => x !== false)
      .map((i) =>
        i == null
          ? h('hr')
          : i.nodeType
            ? i
            : h(
                'button',
                {
                  type: 'button',
                  role: 'menuitem',
                  class: (i.bad ? 'malo ' : '') + (i.on ? 'on' : ''),
                  onclick: () => {
                    close();
                    i.run();
                  },
                },
                i.icon && icon(i.icon),
                i.label,
              ),
      ),
  );
  m.addEventListener('click', (e) => e.target.closest('[data-cierra]') && close());
  const host =
    (at.nodeType ? at : document.elementFromPoint(at.x, at.y))?.closest?.('dialog') || document.body;
  host.append(m);
  const r = at.nodeType ? at.getBoundingClientRect() : { left: at.x, right: at.x, bottom: at.y, top: at.y };
  const b = m.getBoundingClientRect();
  m.style.left = clamp(r.left, 8, Math.max(8, innerWidth - b.width - 8)) + 'px';
  m.style.top =
    (r.bottom + b.height + 8 > innerHeight && r.top > b.height
      ? r.top - b.height - 4
      : clamp(r.bottom + 4, 8, Math.max(8, innerHeight - b.height - 8))) + 'px';
  const out = (e) => {
    if (!m.contains(e.target)) close();
  };
  const key = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
      at.focus?.();
    }
    if (!['ArrowDown', 'ArrowUp'].includes(e.key) || e.target.matches?.('input,select')) return;
    e.preventDefault();
    const all = $$('button', m),
      i = all.indexOf(document.activeElement);
    all[(i + (e.key === 'ArrowDown' ? 1 : all.length - 1 + (i < 0))) % all.length]?.focus();
  };
  const close = () => {
    m.remove();
    removeEventListener('pointerdown', out, true);
    removeEventListener('keydown', key, true);
    openMenu = null;
  };
  openMenu = close;
  setTimeout(() => {
    addEventListener('pointerdown', out, true);
  });
  addEventListener('keydown', key, true);
  if (at.nodeType) $('button,input', m)?.focus({ preventScroll: true });
  return close;
}

export function pickFile(accept) {
  return new Promise((done) => {
    const i = h('input', { type: 'file', accept });
    i.onchange = () => done(i.files[0]);
    i.click();
  });
}
/** Sube una imagen, reducida si es enorme. */
export async function upload(file, max = 4096) {
  if (!file?.type.startsWith('image/')) throw new Error('Elige una imagen');
  let blob = file;
  if (file.type !== 'image/gif') {
    const bmp = await createImageBitmap(file).catch(() => {
      throw new Error('No se puede leer esa imagen');
    });
    if (Math.max(bmp.width, bmp.height) > max || !/png|jpeg/.test(file.type)) {
      const k = Math.min(1, max / Math.max(bmp.width, bmp.height)),
        cv = h('canvas');
      cv.width = bmp.width * k;
      cv.height = bmp.height * k;
      cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
      blob = await new Promise((r) =>
        cv.toBlob(r, /png|webp/.test(file.type) ? 'image/png' : 'image/jpeg', 0.9),
      );
    }
  }
  return (await api('file', { body: blob })).url;
}
export function download(blob, name) {
  const a = h('a', { href: URL.createObjectURL(blob), download: name.replace(/[\\/:*?"<>|]/g, ' ') });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
/** Retrato con botón para cambiarlo. */
export function portrait(obj, onset, cls = '') {
  const b = h('button.retrato', { type: 'button', class: cls, 'aria-label': 'Imagen', title: 'Imagen' });
  const draw = () =>
    b.replaceChildren(
      obj.img ? h('img', { src: obj.img, alt: '', referrerpolicy: 'no-referrer' }) : icon('imagen'),
    );
  b.onclick = async (e) => {
    const pick = async () => {
      try {
        const f = await pickFile('image/*');
        if (f) {
          onset(await upload(f, 1200));
          draw();
        }
      } catch (x) {
        oops(x);
      }
    };
    obj.img
      ? menu(b, [
          { label: 'Ver', icon: 'ampliar', run: () => showImage(obj.img) },
          { label: 'Cambiar', icon: 'imagen', run: pick },
          {
            label: 'Quitar',
            icon: 'basura',
            run: () => {
              onset(null);
              draw();
            },
          },
        ])
      : pick();
  };
  draw();
  return b;
}
export const showImage = (src) =>
  dialog('Imagen', () => h('img.grande', { src, alt: '', referrerpolicy: 'no-referrer' }), { wide: true });
