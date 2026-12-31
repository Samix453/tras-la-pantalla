// Abre la app sin cobertura: sirve lo guardado y, con conexión, lo renueva entero para la próxima vez.
// shortcut: si una versión nueva estrena un archivo, la primera apertura tras renovarse necesita conexión.
const CAJA = 'bolsillo';
addEventListener('install', () => skipWaiting());
addEventListener('activate', (e) => e.waitUntil(clients.claim()));
addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    caches
      .open(CAJA)
      .then((c) => c.match(e.request, { ignoreSearch: true }))
      .then((r) => r || fetch(e.request)),
  );
});
// la página dice qué archivos usa; addAll es todo o nada: no se mezclan versiones
addEventListener('message', (e) => {
  e.waitUntil(
    caches
      .open(CAJA)
      .then((c) => c.addAll(e.data.map((u) => new Request(u, { cache: 'no-cache' }))))
      .catch(() => {}),
  );
});
