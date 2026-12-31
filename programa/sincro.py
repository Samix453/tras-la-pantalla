"""Lleva las partidas de un equipo a otro por una carpeta en la nube (OneDrive, Drive, Dropbox…).

Cada equipo escribe solo su archivo, con todo lo que tiene, y lee los de los demás. De cada elemento
queda la versión más reciente; los borrados también viajan (filas con j vacío).
"""

import gzip, json, os, platform, re, sys, threading, time, winreg
from pathlib import Path

import copias

NOMBRE = "Tras la Pantalla"
EQUIPO = re.sub(r"[^\w-]", "-", platform.node()) or "equipo"
CADA = 30  # segundos
APPS = ("Aplicaciones", "Apps")  # donde Dropbox pone la carpeta de cada app
ID = re.compile(r"[\w-]{1,64}")
IMAGEN = re.compile(r"\w+\.(png|jpg|webp|gif)")


def escribir(destino, datos):
    """Entero o nada: la nube nunca ve un archivo a medias."""
    tmp = destino.with_name(destino.name + ".tmp")
    tmp.write_bytes(datos)
    os.replace(tmp, destino)


def propuestas():
    """Carpetas que se suben de verdad. La de OneDrive existe aunque no haya sesión: solo vale con cuenta."""
    casa, sitios = Path.home(), []
    for cuenta in ("Personal", "Business1"):
        try:
            with winreg.OpenKey(
                winreg.HKEY_CURRENT_USER, r"Software\Microsoft\OneDrive\Accounts" + "\\" + cuenta
            ) as k:
                sitios.append(winreg.QueryValueEx(k, "UserFolder")[0])
        except OSError:
            pass
    dropbox = casa / "Dropbox"
    try:  # dónde está de verdad lo dice Dropbox
        info = Path(os.environ.get("LOCALAPPDATA", casa), "Dropbox", "info.json")
        dropbox = Path(json.loads(info.read_text("utf8"))["personal"]["path"])
    except (OSError, ValueError, KeyError, TypeError):
        pass
    # si está la carpeta de la app de bolsillo, es esa: el móvil no ve ninguna otra
    sitios = [d for n in APPS for d in sorted((dropbox / n).glob(NOMBRE + "*"))] + sitios
    sitios += [dropbox, casa / "Mi unidad", casa / "My Drive", "G:/Mi unidad", "G:/My Drive"]
    return list(dict.fromkeys(str(Path(s)) for s in sitios if s and os.path.isdir(s)))


def leer(archivo):
    pack = json.loads(gzip.decompress(archivo.read_bytes()))
    if pack["formato"] != 1:
        raise ValueError("El otro equipo tiene una versión más nueva de la app")
    filas = []
    for c, coll, id_, j, t in pack["filas"]:
        if not all(ID.fullmatch(x) for x in (c, coll, id_)) or (j is not None and json.loads(j)["id"] != id_):
            raise ValueError("Archivo dañado: " + archivo.name)
        filas.append((c, coll, id_, j, float(t)))
    return str(pack["equipo"]), float(pack["hora"]), filas


class Sincro:
    def __init__(self, con, lock, datos, avisar):
        self.con, self.lock, self.datos, self.avisar = con, lock, datos, avisar
        self.ajuste = datos / "sincro.json"  # propio de cada equipo: no viaja
        self.turno, self.primera = threading.Lock(), threading.Event()
        self.carpeta = json.loads(self.ajuste.read_text("utf8"))["carpeta"] if self.ajuste.exists() else ""
        self.olvidar()

    def olvidar(self):
        self.vistos, self.equipos, self.subido, self.copiado, self.error = {}, {}, None, False, ""

    def estado(self):
        return {
            "carpeta": self.carpeta,
            "equipos": [{"nombre": n, "hora": h, "este": n == EQUIPO} for n, h in self.equipos.items()],
            "error": self.error,
            "propuestas": propuestas(),
        }

    def elegir(self, carpeta):
        if carpeta and not (os.path.isabs(carpeta) and os.path.isdir(carpeta)):
            raise ValueError("Esa carpeta no existe")
        with self.turno:
            if carpeta != self.carpeta:
                self.olvidar()
                self.carpeta = carpeta
                escribir(self.ajuste, json.dumps({"carpeta": carpeta}).encode())
        self.ciclo()

    def ciclo(self):
        """Trae lo de los demás y deja lo de aquí. Un fallo no para la partida: se reintenta."""
        with self.turno:
            if self.carpeta:
                try:
                    self.pasar()
                except Exception as e:  # noqa: BLE001 - nube sin conexión, disco lleno, archivo raro…
                    print("Sincronizar:", repr(e), file=sys.stderr)
                    self.error = str(e) if isinstance(e, ValueError) else "No se puede usar la carpeta"
        self.primera.set()

    def bucle(self):
        while True:
            self.ciclo()
            time.sleep(CADA)

    def pasar(self):
        base = Path(self.carpeta)
        if not base.is_dir():
            raise ValueError("No se encuentra la carpeta")
        if (
            base.name != NOMBRE or base.parent.name in APPS
        ):  # el móvil busca siempre dentro (bolsillo/nube.js)
            base /= NOMBRE
        nube, aqui = base / "archivos", self.datos / "archivos"
        nube.mkdir(parents=True, exist_ok=True)
        error = ""
        for f in sorted(base.glob("*.tlp")):  # también el propio y las copias que haga la nube
            try:
                s = f.stat()
                marca = (s.st_mtime_ns, s.st_size)
                if self.vistos.get(f.name) == marca:
                    continue
                equipo, hora, filas = leer(f)
                self.unir(filas)
                self.vistos[f.name] = marca
                self.equipos[equipo] = max(hora, self.equipos.get(equipo, 0))
            except (OSError, EOFError, ValueError, KeyError, TypeError) as e:  # los demás archivos sí se leen
                print("Sincronizar:", f.name, repr(e), file=sys.stderr)
                error = str(e) if type(e) is ValueError else "No se puede leer " + f.name
        en_nube, en_casa = ({x for x in os.listdir(d) if IMAGEN.fullmatch(x)} for d in (nube, aqui))
        for n in en_nube - en_casa:
            escribir(aqui / n, (nube / n).read_bytes())
        for n in en_casa - en_nube:
            escribir(nube / n, (aqui / n).read_bytes())
        with self.lock:
            cambios = self.con.total_changes
            filas = self.con.execute("SELECT c, coll, id, j, t FROM ent ORDER BY rowid").fetchall()
        if cambios != self.subido:
            propio, hora = base / (EQUIPO + ".tlp"), time.time()
            pack = {"formato": 1, "equipo": EQUIPO, "hora": hora, "filas": filas}
            escribir(propio, gzip.compress(json.dumps(pack, ensure_ascii=False).encode()))
            s = propio.stat()
            self.vistos[propio.name] = (s.st_mtime_ns, s.st_size)
            self.subido, self.equipos[EQUIPO] = cambios, hora
        self.error = error

    def unir(self, filas):
        with self.lock:
            hay = {(c, k, i): t for c, k, i, t in self.con.execute("SELECT c, coll, id, t FROM ent")}
            nuevas = [f for f in filas if f[4] > hay.get(f[:3], -1)]
            if not nuevas:
                return
            if hay and not self.copiado:  # por si en los dos equipos se cambió lo mismo
                copias.guardar(self.con, self.datos / "copias", "antes-de-sincronizar")
                self.copiado = True
            with self.con:
                self.con.executemany(
                    "INSERT INTO ent VALUES (?,?,?,?,?) ON CONFLICT DO UPDATE SET j=excluded.j, t=excluded.t",
                    nuevas,
                )
            for c, coll, id_, j, _ in nuevas:
                self.avisar({"c": c, "coll": coll, "id": id_, "obj": j and json.loads(j), "by": ""})
