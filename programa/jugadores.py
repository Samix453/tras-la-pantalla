"""Enlace para los jugadores: otro servidor, en otro puerto, que enseña y recoge lo que piden.

No ve la base de datos. La app del máster le deja la vista ya filtrada (`web/js/vista.js`) y el fondo del
mapa ya recortado por la niebla (`web/js/publicar.js`); aquí no llega nada más. Hace falta la clave del enlace.
Cada móvil recibe solo la ficha del personaje que lleva. Lo que pide (moverse, tirar, vida) espera aquí a que
la app del máster lo recoja y decida si vale (`web/js/pedidos.js`).
"""

import hashlib, hmac, json, os, re, secrets, socket, sys, threading, urllib.parse
from http.server import ThreadingHTTPServer

from red import Base

RED = os.environ.get("TLP_RED", "0.0.0.0")
LETRAS = "abcdefghjkmnpqrstuvwxyz23456789"  # sin las que se confunden al copiarlas a mano
CODIGO = re.compile(
    r"/(css/[\w-]+\.css|fonts/[\w-]+\.woff2|js/(jugadores|movil|lamina|objetos|temas|nucleo|nucleo/\w+)\.js|[\w-]+\.(svg|png|ico)"
    r"|js/(personajes|dados|criaturas|compendio|editor|vinculos|lista|reglas|azar)\.js)"  # la ficha y lo que usa
)
TOPE = 40  # pantallas a la vez
NADA = json.dumps({"tokens": [], "turnos": [], "grupo": []})
LLAVE = re.compile(r"[0-9a-f]{24}")  # la inventa cada móvil y lo distingue de los demás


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

    def trozos(self):
        path = urllib.parse.unquote(urllib.parse.urlparse(self.path).path)
        clave, _, resto = path[1:].partition("/")
        return path, clave, resto, hmac.compare_digest(clave.encode(), self.mesa.clave.encode())

    def do_GET(self):
        m = self.mesa
        path, clave, resto, vale = self.trozos()
        try:
            if CODIGO.fullmatch(path):
                return self.archivo(m.web, path[1:], Cache_Control="no-cache")
            if not vale:
                return self.reply({"error": "No existe"}, 404)
            if path == "/" + clave:
                return self.reply(code=302, Location=f"/{clave}/")
            if not resto:
                return self.archivo(
                    m.web, "jugadores.html", Cache_Control="no-store", Referrer_Policy="no-referrer"
                )
            if resto == "eventos" and len(m.clients) < TOPE:
                llave = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query).get("llave", [""])[0]
                return self.emitir(m.clients, lambda: m.mensaje(llave), llave)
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

    def do_POST(self):
        try:
            n = int(self.headers.get("Content-Length") or 0)
            if not 0 < n <= 2000:
                self.close_connection = True
                return self.reply({"error": "Demasiado largo"}, 413)
            raw = self.rfile.read(n)
            _, _, resto, vale = self.trozos()
            hacer = {"elegir": self.mesa.elegir, "accion": self.mesa.pedir}.get(resto)
            if not vale or not hacer:
                return self.reply({"error": "No existe"}, 404)
            d = json.loads(raw)
            if not isinstance(d, dict) or not LLAVE.fullmatch(str(d.get("llave"))):
                raise ValueError("Datos no válidos")
            hacer(d.pop("llave"), d)
            self.reply({"ok": True})
        except (ConnectionError, TimeoutError):
            self.close_connection = True
        except UnicodeError:
            self.reply({"error": "Datos no válidos"}, 400)
        except (ValueError, RecursionError) as e:
            self.reply({"error": str(e)}, 400)


class Servidor(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = os.name != "nt"

    def handle_error(self, request, client_address):  # un móvil que se va no es un error
        if not isinstance(sys.exc_info()[1], OSError):
            super().handle_error(request, client_address)


class Mesa:
    def __init__(self, web, archivos, puerto, avisar):
        self.web, self.archivos, self.puerto, self.avisar = web, archivos, puerto, avisar
        self.turno = threading.Lock()
        self.srv, self.c = None, None
        self.olvidar()

    def olvidar(self):
        self.clave, self.vista, self.fondos, self.clients = secrets.token_hex(16), NADA, {}, set()
        self.fichas, self.puestos, self.pedidos = {}, {}, []  # puestos: qué móvil lleva cada personaje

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
            q.put(f'{{"vista":{NADA},"ficha":null}}')
            q.put(None)
        self.srv.shutdown()
        self.srv.server_close()
        self.srv, self.c = None, None
        self.olvidar()  # el enlace viejo ya no vale

    def pc(self, llave):
        return next((p for p, x in self.puestos.items() if x == llave), None)

    def mensaje(self, llave):
        return f'{{"vista":{self.vista},"ficha":{self.fichas.get(self.pc(llave), "null")}}}'

    def elegir(self, llave, d):
        """Un personaje, un móvil. Queda libre si el que lo llevaba ya no está conectado."""
        pc = d.get("pc")
        with self.turno:
            if pc is not None and (not isinstance(pc, str) or pc not in self.fichas):
                raise ValueError("Ese personaje no está en la mesa")
            otro = self.puestos.get(pc)
            if otro not in (None, llave) and any(q.llave == otro for q in list(self.clients)):
                raise ValueError("Ya lo lleva otro móvil")
            resto = {p: x for p, x in self.puestos.items() if x != llave and p != pc}
            self.puestos = {**resto, pc: llave} if pc else resto
            for q in list(self.clients):
                if q.llave in (llave, otro):
                    q.put(self.mensaje(q.llave))

    def pedir(self, llave, accion):
        json.dumps(accion, allow_nan=False, ensure_ascii=False).encode()  # que la app pueda leerlo
        with self.turno:
            pc = self.pc(llave)
            if not pc:
                raise ValueError("Elige antes un personaje")
            if len(self.pedidos) >= 50:
                raise ValueError("Espera un momento")
            self.pedidos.append({**accion, "pc": pc})
            c = self.c
        self.avisar({"c": c, "coll": "jugadores", "id": "", "obj": None, "by": ""})

    def recoger(self):
        with self.turno:
            pedidos, self.pedidos = self.pedidos, []
        return pedidos

    def propio(self, datos):
        """Las imágenes, por la dirección del enlace."""
        texto = json.dumps(datos, ensure_ascii=False)
        return re.sub(r'"/((?:archivos|fondo)/[\w.]+")', rf'"/{self.clave}/\1', texto)

    def publicar(self, c, vista, fichas):
        with self.turno:
            if not self.srv or self.c != c or not isinstance(vista, dict) or not isinstance(fichas, dict):
                raise ValueError("Ya no se comparte")
            self.vista = self.propio(vista)
            self.fichas = {pc: self.propio(f) for pc, f in fichas.items()}
            for q in list(self.clients):
                q.put(self.mensaje(q.llave))

    def fondo(self, datos):
        if not self.srv or datos[:2] != b"\xff\xd8":
            raise ValueError("Ya no se comparte")
        nombre = "fondo/" + hashlib.sha256(datos).hexdigest()[:24]
        self.fondos = dict([*self.fondos.items(), (nombre, datos)][-4:])  # en memoria: no se guarda
        return "/" + nombre
