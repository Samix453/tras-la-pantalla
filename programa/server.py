"""Tras la Pantalla: servidor local. Solo biblioteca estándar de Python 3.9+."""

import hashlib, io, json, mimetypes, os, queue, re, shutil, sqlite3, sys, threading, time, urllib.error, urllib.parse, urllib.request, uuid, webbrowser, zipfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import nivel20, oficina
from sincro import Sincro

WEB = Path(__file__).resolve().parent / "web"
ROOT = WEB.parent.parent
DATA = Path(os.environ.get("TLP_DATOS", ROOT / "datos"))
FILES = DATA / "archivos"
PORT = int(os.environ.get("TLP_PUERTO", 5320))
URL = f"http://127.0.0.1:{PORT}/"
MAX_BODY = 80 * 1024 * 1024
ID = re.compile(r"^[\w-]{1,64}$")
IMG = {"image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp", "image/gif": ".gif"}
mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("font/woff2", ".woff2")

lock = threading.RLock()
clients = set()


def connect():
    FILES.mkdir(parents=True, exist_ok=True)
    path = DATA / "partidas.db"
    if path.exists():  # una copia por día, las diez últimas
        copies = DATA / "copias"
        copies.mkdir(exist_ok=True)
        today = copies / time.strftime("partidas-%Y-%m-%d.db")
        if not today.exists():
            src, dst = sqlite3.connect(path), sqlite3.connect(today)
            src.backup(dst)
            src.close()
            dst.close()
            for old in sorted(copies.glob("partidas-*.db"))[:-10]:
                old.unlink()
    con = sqlite3.connect(path, check_same_thread=False)
    con.execute(
        "CREATE TABLE IF NOT EXISTS ent (c TEXT, coll TEXT, id TEXT, j TEXT, t REAL, PRIMARY KEY (c, coll, id))"
    )
    con.commit()
    return con


db = sincro = None


def put(c, coll, id_, obj):
    with lock:
        db.execute(
            # siempre posterior a lo que había, aunque el reloj del otro equipo vaya adelantado
            "INSERT INTO ent VALUES (?,?,?,?,?) ON CONFLICT DO UPDATE SET j=excluded.j, t=MAX(excluded.t, t + 0.001)",
            (c, coll, id_, json.dumps(obj, ensure_ascii=False), time.time()),
        )
        db.commit()


def load(c):
    out = {}
    with lock:
        for coll, j in db.execute("SELECT coll, j FROM ent WHERE c=? AND j IS NOT NULL ORDER BY rowid", (c,)):
            out.setdefault(coll, []).append(json.loads(j))
    return out


def broadcast(msg):
    data = json.dumps(msg, ensure_ascii=False)
    for q in list(clients):
        q.put(data)


def save_file(data, mime):
    ext = IMG.get((mime or "").split(";")[0].strip())
    if not ext:
        raise ValueError("Formato de imagen no admitido (usa PNG, JPG, WebP o GIF)")
    name = hashlib.sha1(data).hexdigest()[:20] + ext
    (FILES / name).write_bytes(data)
    return "/archivos/" + name


def fetch(url, allowed, tries=3):
    """Descarga solo de dominios permitidos, también tras redirecciones."""

    def ok(u):
        p = urllib.parse.urlparse(u)
        return p.scheme == "https" and any(
            p.hostname == a or (a.startswith(".") and (p.hostname or "").endswith(a)) for a in allowed
        )

    class Redirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, headers, newurl):
            if not ok(newurl):
                raise ValueError(
                    "Ese enlace no es público. Compártelo con «cualquier persona con el enlace»."
                )
            return super().redirect_request(req, fp, code, msg, headers, newurl)

    if not ok(url):
        raise ValueError("Enlace no válido")
    opener = urllib.request.build_opener(Redirect)
    for n in range(tries):
        req = urllib.request.Request(
            url,
            headers={"User-Agent": "Mozilla/5.0 (compatible; TrasLaPantalla/1.0)", "Accept-Language": "es"},
        )
        try:
            with opener.open(req, timeout=30) as r:
                body = r.read(MAX_BODY)
                if r.status == 200 and body:
                    return body, r.headers
        except urllib.error.HTTPError as e:
            if e.code in (401, 403, 404):
                raise ValueError("Ese enlace no es público o no existe") from None
        except urllib.error.URLError:
            raise ValueError("Sin conexión a Internet") from None
        time.sleep(1.5 * (n + 1))
    raise ValueError("La web no responde ahora mismo. Prueba en un minuto.")


def filename(headers, default):
    m = re.search(r"filename\*=UTF-8''([^;]+)", headers.get("Content-Disposition", ""))
    return os.path.splitext(urllib.parse.unquote(m[1]))[0] if m else default


def import_character(url):
    m = re.match(r"^\s*(?:https?://)?(?:www\.)?nivel20\.com(/[\w/-]*characters/[\w%.-]+)", url)
    if not m:
        raise ValueError("Pega el enlace de una ficha de nivel20.com")
    clean = "https://nivel20.com" + re.sub(r"/print\.pdf.*$", "", m[1])
    body, _ = fetch(clean, ["nivel20.com"])
    ch = nivel20.parse(body.decode("utf-8", "replace"))
    ch["url"] = clean
    return ch


def import_google(url):
    m = re.search(r"docs\.google\.com/(document|spreadsheets)/d/([\w-]+)", url)
    if not m:
        raise ValueError("Pega un enlace de Google Docs o Google Sheets")
    kind, gid = m[1], m[2]
    fmt = "docx" if kind == "document" else "xlsx"
    body, h = fetch(
        f"https://docs.google.com/{kind}/d/{gid}/export?format={fmt}",
        ["docs.google.com", ".googleusercontent.com"],
    )
    if body[:2] != b"PK":
        raise ValueError("Ese enlace no es público. Compártelo con «cualquier persona con el enlace».")
    src = f"https://docs.google.com/{kind}/d/{gid}/edit"
    if fmt == "docx":
        return {
            "kind": "doc",
            "name": filename(h, "Documento de Google"),
            "body": oficina.docx_to_html(body, save_file),
            "src": src,
        }
    return {
        "kind": "sheet",
        "name": filename(h, "Hoja de Google"),
        "tabs": oficina.xlsx_to_tabs(body),
        "src": src,
    }


def export_zip(c):
    data = load(c)
    camp = next((x for x in load("_").get("campaigns", []) if x["id"] == c), None)
    if not camp:
        raise ValueError("Esa campaña no existe")
    text = json.dumps(
        {
            "formato": 1,
            "campaign": camp,
            "data": data,
            "library": {k: v for k, v in load("_").items() if k in ("creatures", "items", "tables")},
        },
        ensure_ascii=False,
    )
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("campaña.json", text)
        for n in set(re.findall(r"/archivos/([\w.]+)", text)):
            if (FILES / n).exists():
                z.write(FILES / n, "archivos/" + n)
    return buf.getvalue(), camp["name"]


def import_zip(body):
    try:
        with zipfile.ZipFile(io.BytesIO(body)) as z:
            pack = json.loads(z.read("campaña.json"))
            camp, data = dict(pack["campaign"]), pack["data"]
            for n in z.namelist():
                if re.fullmatch(r"archivos/\w+\.(png|jpg|webp|gif)", n):
                    (FILES / n[9:]).write_bytes(z.read(n))
    except (zipfile.BadZipFile, KeyError, ValueError, TypeError):
        raise ValueError("Ese archivo no es una campaña exportada") from None
    have = {(k, x["id"]) for k, v in load("_").items() for x in v}
    for coll, rows in pack.get("library", {}).items():  # lo que ya tienes no se pisa
        for x in rows:
            if coll in ("creatures", "items", "tables") and ID.match(x["id"]) and (coll, x["id"]) not in have:
                put("_", coll, x["id"], x)
    return add_campaign(camp, data)


def add_campaign(camp, data):
    camp["id"] = uuid.uuid4().hex[:12]
    camp["created"] = int(time.time() * 1000)
    for coll, rows in data.items():
        for x in rows:
            if ID.match(coll) and ID.match(str(x.get("id", ""))):
                put(camp["id"], coll, x["id"], x)
    put("_", "campaigns", camp["id"], camp)
    return camp


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *a):
        pass

    def reply(self, body=b"", code=200, ctype="application/json; charset=utf-8", **headers):
        if not isinstance(body, bytes):
            body = json.dumps(body, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("X-Content-Type-Options", "nosniff")
        for k, v in headers.items():
            self.send_header(k.replace("_", "-"), v)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def guard(self):
        """Nadie de fuera: ni otra web abierta en el navegador ni un dominio que apunte aquí."""
        host = (self.headers.get("Host") or "").rsplit(":", 1)[0]
        origin = self.headers.get("Origin")
        if host not in ("localhost", "127.0.0.1") or (origin and origin != "http://" + self.headers["Host"]):
            self.close_connection = True
            self.reply({"error": "Prohibido"}, 403)
            return False
        return True

    def body(self):
        n = int(self.headers.get("Content-Length") or 0)
        if n > MAX_BODY:
            self.close_connection = True
            raise ValueError("Archivo demasiado grande (máximo 80 MB)")
        return self.rfile.read(n)

    def run(self, fn):
        if not self.guard():
            return
        try:
            fn(urllib.parse.unquote(urllib.parse.urlparse(self.path).path))
        except (ConnectionError, TimeoutError):
            self.close_connection = True
        except ValueError as e:
            self.reply({"error": str(e)}, 400)
        except Exception as e:  # noqa: BLE001 - el servidor debe seguir vivo durante la partida
            print("Error:", self.path, repr(e), file=sys.stderr)
            self.reply({"error": "Algo ha fallado al procesar eso"}, 500)

    do_GET = do_HEAD = lambda s: s.run(s.get)
    do_PUT = lambda s: s.run(s.put)
    do_DELETE = lambda s: s.run(s.delete)
    do_POST = lambda s: s.run(s.post)

    def get(self, path):
        if path == "/api/events":
            return self.events()
        if path == "/api/sincro":
            return self.reply(sincro.estado())
        if path.startswith("/api/all/"):
            return self.reply(load(path[9:]))
        if path.startswith("/api/export/"):
            data, name = export_zip(path[12:])
            return self.reply(
                data,
                ctype="application/zip",
                Content_Disposition="attachment; filename*=UTF-8''"
                + urllib.parse.quote(name + ".campaña.zip"),
            )
        base, rel = (
            (FILES, path[10:])
            if path.startswith("/archivos/")
            else (WEB, {"/": "index.html", "/jugadores": "jugadores.html"}.get(path, path[1:]))
        )
        f = (base / rel).resolve()
        if base.resolve() not in f.parents or not f.is_file():
            return self.reply({"error": "No existe"}, 404)
        cache = "max-age=31536000, immutable" if base is FILES or f.suffix == ".woff2" else "no-cache"
        self.reply(
            f.read_bytes(),
            ctype=(mimetypes.guess_type(f.name)[0] or "application/octet-stream")
            + ("; charset=utf-8" if f.suffix in (".html", ".js", ".css", ".json") else ""),
            Cache_Control=cache,
        )

    def events(self):
        q = queue.Queue()
        clients.add(q)
        self.close_connection = True
        try:
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream")
            self.send_header("Cache-Control", "no-cache")
            self.end_headers()
            self.wfile.write(b": hola\n\n")
            self.wfile.flush()
            while True:
                try:
                    msg = "data: " + q.get(timeout=2) + "\n\n"
                except queue.Empty:
                    msg = ": sigo aqui\n\n"
                self.wfile.write(msg.encode())
                self.wfile.flush()
        except OSError:
            pass
        finally:
            clients.discard(q)

    def entity(self, path):
        parts = path.split("/")
        if len(parts) != 6 or parts[2] != "e" or not all(ID.match(p) for p in parts[3:]):
            raise ValueError("Ruta no válida")
        return parts[3:]

    def put(self, path):
        raw = self.body()
        c, coll, id_ = self.entity(path)
        obj = json.loads(raw)
        if not isinstance(obj, dict) or obj.get("id") != id_:
            raise ValueError("Datos no válidos")
        put(c, coll, id_, obj)
        broadcast({"c": c, "coll": coll, "id": id_, "obj": obj, "by": self.headers.get("X-Cliente", "")})
        self.reply({"ok": True})

    def delete(self, path):
        c, coll, id_ = self.entity(path)
        with lock:
            # se vacía en vez de quitarse: así el borrado llega también al otro equipo
            borra, t = "UPDATE ent SET j=NULL, t=MAX(?, t + 0.001) WHERE j IS NOT NULL AND c=?", time.time()
            db.execute(borra + " AND coll=? AND id=?", (t, c, coll, id_))
            if c == "_" and coll == "campaigns":
                db.execute(borra, (t, id_))
            db.commit()
        broadcast({"c": c, "coll": coll, "id": id_, "obj": None, "by": self.headers.get("X-Cliente", "")})
        self.reply({"ok": True})

    def post(self, path):
        raw = self.body()
        js = lambda: json.loads(raw)
        if path == "/api/abrir":  # las webs, en el navegador de siempre y con sus sesiones
            url = str(js().get("url", ""))
            if not url.startswith(("https://", "http://")):
                raise ValueError("Dirección no válida")
            webbrowser.open(url)
            return self.reply({"ok": True})
        if path == "/api/sincro":
            sincro.elegir(str(js().get("carpeta", "")).strip())
            return self.reply(sincro.estado())
        if path == "/api/file":
            return self.reply({"url": save_file(raw, self.headers.get("Content-Type"))})
        if path == "/api/nivel20":
            return self.reply(import_character(js()["url"]))
        if path == "/api/nivel20/html":
            return self.reply(nivel20.parse(raw.decode("utf-8", "replace")))
        if path == "/api/google":
            return self.reply(import_google(js()["url"]))
        if path == "/api/docx-in":
            return self.reply({"body": oficina.docx_to_html(raw, save_file)})
        if path == "/api/xlsx-in":
            return self.reply({"tabs": oficina.xlsx_to_tabs(raw)})
        if path == "/api/docx-out":
            read = lambda u: (
                (FILES / Path(u).name).read_bytes()
                if u.startswith("/archivos/") and (FILES / Path(u).name).is_file()
                else None
            )
            return self.reply(
                oficina.html_to_docx(js()["html"], read),
                ctype="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
        if path == "/api/xlsx-out":
            return self.reply(
                oficina.tabs_to_xlsx(js()["tabs"]),
                ctype="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            )
        if path == "/api/import":
            return self.reply(import_zip(raw))
        if path == "/api/campaign":
            d = js()
            return self.reply(add_campaign(d["campaign"], d.get("data", {})))
        if path.startswith("/api/dup/"):
            camp = next((x for x in load("_").get("campaigns", []) if x["id"] == path[9:]), None)
            if not camp:
                raise ValueError("Esa campaña no existe")
            return self.reply(add_campaign({**camp, "name": camp["name"] + " (copia)"}, load(camp["id"])))
        self.reply({"error": "No existe"}, 404)


class Server(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = os.name != "nt"  # en Windows dejaría abrir dos servidores en el mismo puerto


def crear():
    """OSError si ya hay una copia en marcha."""
    global db, sincro
    srv = Server(("127.0.0.1", PORT), Handler)
    db = connect()
    sincro = Sincro(db, lock, DATA, broadcast)
    threading.Thread(target=sincro.bucle, daemon=True).start()
    return srv


if __name__ == "__main__":  # solo el servidor, para programar o para otro navegador
    try:
        srv = crear()
    except OSError:
        sys.exit(f"Ya está en marcha: {URL}")
    print(f"{URL}  (Ctrl+C para parar)")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        sincro.ciclo()
