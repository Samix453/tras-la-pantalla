// Dropbox: dar permiso y llevar y traer las partidas. Cada equipo escribe solo su archivo y lee los demás.
import { uid } from '../js/nucleo.js';
import { unir, envio } from './ideas.js';

// «App key» de la app creada en dropbox.com/developers. No es secreta: sin tu permiso no abre nada.
export const APP = 'm1o9njzb5sadocd';
const API = 'https://api.dropboxapi.com/',
  ARCHIVOS = 'https://content.dropboxapi.com/2/files/',
  CARPETA = '/Tras la Pantalla'; // la que crea sincro.py dentro de la carpeta de la app

const json = (k) => JSON.parse(localStorage[k] || 'null');
export const conectado = () => !!localStorage.sesion;
const base64 = (b) =>
  btoa(String.fromCharCode(...new Uint8Array(b)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
const aqui = () => location.origin + location.pathname;

export async function entrar() {
  const v = base64(crypto.getRandomValues(new Uint8Array(32))),
    state = uid();
  localStorage.permiso = JSON.stringify({ v, state });
  const reto = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v));
  location.href =
    'https://www.dropbox.com/oauth2/authorize?' +
    new URLSearchParams({
      client_id: APP,
      response_type: 'code',
      token_access_type: 'offline',
      code_challenge: base64(reto),
      code_challenge_method: 'S256',
      redirect_uri: aqui(),
      state,
    });
}
/** De vuelta de Dropbox, con el permiso en la dirección. */
export async function volver() {
  const q = new URLSearchParams(location.search),
    p = json('permiso');
  if (!q.has('state')) return;
  history.replaceState(null, '', aqui());
  delete localStorage.permiso;
  if (!q.has('code')) return; // ha dicho que no
  if (p?.state !== q.get('state')) throw new Error('El permiso no es de esta app. Conecta otra vez');
  await pedirSesion({
    grant_type: 'authorization_code',
    code: q.get('code'),
    code_verifier: p.v,
    redirect_uri: aqui(),
  });
}
async function pedirSesion(datos) {
  const r = await fetch(API + 'oauth2/token', {
    method: 'POST',
    body: new URLSearchParams({ client_id: APP, ...datos }),
  });
  if (r.status === 400) {
    delete localStorage.sesion;
    throw new Error('Conecta otra vez Dropbox');
  }
  if (!r.ok) throw new Error('Dropbox no responde');
  const s = await r.json();
  localStorage.sesion = JSON.stringify({
    pase: s.access_token,
    caduca: Date.now() + (s.expires_in - 60) * 1000,
    renueva: s.refresh_token || datos.refresh_token,
  });
}
const renovar = () => pedirSesion({ grant_type: 'refresh_token', refresh_token: json('sesion').renueva });

async function llamar(url, headers, body, otra) {
  if (json('sesion').caduca < Date.now()) await renovar();
  const r = await fetch(url, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + json('sesion').pase, ...headers },
    body,
  });
  if (r.status === 401 && !otra) {
    await renovar();
    return llamar(url, headers, body, true);
  }
  return r;
}
const bien = (r) => {
  if (!r.ok) throw new Error(r.status === 507 ? 'Dropbox está lleno' : 'Dropbox no responde');
  return r;
};
async function listar() {
  const pide = (ruta, datos) =>
    llamar(API + '2/files/' + ruta, { 'Content-Type': 'application/json' }, JSON.stringify(datos));
  let r = await pide('list_folder', { path: CARPETA });
  if (r.status === 409) return []; // aún no hay carpeta
  const todo = [];
  for (;;) {
    const p = await bien(r).json();
    todo.push(...p.entries);
    if (!p.has_more) return todo.filter((e) => e['.tag'] === 'file' && e.name.endsWith('.tlp'));
    r = await pide('list_folder/continue', { cursor: p.cursor });
  }
}
const por = (datos, Paso) => new Response(new Blob([datos]).stream().pipeThrough(new Paso('gzip')));

/** Trae lo nuevo de los demás y deja lo de aquí. */
export async function pasar() {
  const vistos = json('vistos') || {};
  let fallo;
  for (const e of await listar()) {
    if (vistos[e.name] === e.rev) continue;
    const r = bien(
      await llamar(ARCHIVOS + 'download', { 'Dropbox-API-Arg': JSON.stringify({ path: e.id }) }),
    );
    try {
      const pack = await por(await r.arrayBuffer(), DecompressionStream).json();
      if (pack.formato !== 1) throw new Error('formato');
      unir(pack.filas);
      vistos[e.name] = e.rev;
      localStorage.vistos = JSON.stringify(vistos);
    } catch (x) {
      console.error(e.name, x); // uno roto no impide mandar lo de aquí
      fallo = 'No se puede leer ' + e.name;
    }
  }
  const { filas, marca } = envio();
  if (marca !== (localStorage.enviado || '')) {
    localStorage.equipo ||= 'Movil-' + uid().slice(0, 4);
    const pack = { formato: 1, equipo: 'Móvil', hora: Date.now() / 1000, filas };
    bien(
      await llamar(
        ARCHIVOS + 'upload',
        {
          'Content-Type': 'application/octet-stream',
          'Dropbox-API-Arg': JSON.stringify({
            path: `${CARPETA}/${localStorage.equipo}.tlp`,
            mode: 'overwrite',
            mute: true,
          }),
        },
        await por(JSON.stringify(pack), CompressionStream).arrayBuffer(),
      ),
    );
    localStorage.enviado = marca;
  }
  if (fallo) throw new Error(fallo);
}
