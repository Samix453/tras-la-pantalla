"""Enlace para los jugadores: otro servidor, en otro puerto, que solo sabe enseñar.

No ve la base de datos. La app del máster le deja la vista ya filtrada (`web/js/vista.js`) y el fondo del
mapa ya recortado por la niebla (`web/js/publicar.js`); aquí no llega nada más. Hace falta la clave del enlace.
"""

import hashlib, hmac, json, os, re, secrets, socket, sys, threading, urllib.parse
from http.server import ThreadingHTTPServer

from red import Base

RED = os.environ.get("TLP_RED", "0.0.0.0")
LETRAS = "abcdefghjkmnpqrstuvwxyz23456789"  # sin las que se confunden al copiarlas a mano
CODIGO = re.compile(
    r"/(css/[\w-]+\.css|fonts/[\w-]+\.woff2|js/(jugadores|lamina|objetos|temas|nucleo|nucleo/\w+)\.js|[\w-]+\.(svg|png|ico))"
)
TOPE = 40  # pantallas a la vez
NADA = json.dumps({"tokens": [], "turnos": []})


def ip():
    """La de este equipo en la wifi. No envía nada: solo pregunta por dónde saldría."""
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            s.connect(("192.0.2.1", 9))
            return s.getsockname()[0]
        except OSError:
            raise ValueError("Conecta este equipo a la wifi") from None


class Vista(Base):
    timeout = 30
    mesa = None

    def do_GET(self):
        m = self.mesa
        path = urllib.parse.unquote(urllib.parse.urlparse(self.path).path)
        clave, _, resto = path[1:].partition("/")
        try:
            if CODIGO.fullmatch(path):
                return self.archivo(m.web, path[1:], Cache_Control="no-cache")
            if not hmac.compare_digest(clave.encode(), m.clave.encode()):
                return self.reply({"error": "No existe"}, 404)
            if path == "/" + clave:
                return self.reply(code=302, Location=f"/{clave}/")
            if not resto:
                return self.archivo(
                    m.web, "jugadores.html", Cache_Control="no-store", Referrer_Policy="no-referrer"
                )
            if resto == "eventos" and len(m.clients) < TOPE:
                return self.emitir(m.clients, lambda: m.vista)
            guarda = {"Cache_Control": "private, max-age=86400"}
            if resto in m.fondos:
                return self.reply(m.fondos[resto], ctype="image/jpeg", **guarda)
            if (
                re.fullmatch(r"archivos/[\w.]+", resto) and f'"{path}"' in m.vista
            ):  # solo lo que se enseña ahora
                return self.archivo(m.archivos, resto[9:], **guarda)
            self.reply({"error": "No existe"}, 404)
        except (ConnectionError, TimeoutError):
            self.close_connection = True

    do_HEAD = do_GET


class Servidor(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = os.name != "nt"

    def handle_error(self, request, client_address):  # un móvil que se va no es un error
        if not isinstance(sys.exc_info()[1], OSError):
            super().handle_error(request, client_address)


class Mesa:
    def __init__(self, web, archivos, puerto):
        self.web, self.archivos, self.puerto = web, archivos, puerto
        self.turno = threading.Lock()
        self.srv, self.c = None, None
        self.olvidar()

    def olvidar(self):
        self.clave, self.vista, self.fondos, self.clients = secrets.token_hex(16), NADA, {}, set()

    def estado(self):
        return {"c": self.c, "enlace": self.srv and f"http://{ip()}:{self.puerto}/{self.clave}"}

    def abrir(self, c):
        with self.turno:
            if self.srv and self.c == c:
                return
            self._cerrar()
            ip()
            try:
                self.srv = Servidor((RED, self.puerto), type("VistaDeMesa", (Vista,), {"mesa": self}))
            except OSError:
                raise ValueError(f"El puerto {self.puerto} está ocupado") from None
            self.c, self.clave = c, "".join(secrets.choice(LETRAS) for _ in range(10))
            threading.Thread(target=self.srv.serve_forever, daemon=True).start()

    def cerrar(self):
        with self.turno:
            self._cerrar()

    def _cerrar(self):
        if not self.srv:
            return
        for q in list(self.clients):
            q.put(NADA)
            q.put(None)
        self.srv.shutdown()
        self.srv.server_close()
        self.srv, self.c = None, None
        self.olvidar()  # el enlace viejo ya no vale

    def publicar(self, c, vista):
        with self.turno:
            if not self.srv or self.c != c or not isinstance(vista, dict):
                raise ValueError("Ya no se comparte")
            texto = json.dumps(vista, ensure_ascii=False)
            self.vista = re.sub(r'"/((?:archivos|fondo)/[\w.]+")', rf'"/{self.clave}/\1', texto)
            for q in list(self.clients):
                q.put(self.vista)

    def fondo(self, datos):
        if not self.srv or datos[:2] != b"\xff\xd8":
            raise ValueError("Ya no se comparte")
        nombre = "fondo/" + hashlib.sha256(datos).hexdigest()[:24]
        self.fondos = dict([*self.fondos.items(), (nombre, datos)][-4:])  # en memoria: no se guarda
        return "/" + nombre
