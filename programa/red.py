"""Lo común a los dos servidores: el del máster (`server.py`) y el de los jugadores (`jugadores.py`)."""

import json, mimetypes, queue
from http.server import BaseHTTPRequestHandler

mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("font/woff2", ".woff2")


class Base(BaseHTTPRequestHandler):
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

    def archivo(self, base, rel, **headers):
        f = (base / rel).resolve()
        if base.resolve() not in f.parents or not f.is_file():
            return self.reply({"error": "No existe"}, 404)
        self.reply(
            f.read_bytes(),
            ctype=(mimetypes.guess_type(f.name)[0] or "application/octet-stream")
            + ("; charset=utf-8" if f.suffix in (".html", ".js", ".css", ".json") else ""),
            **headers,
        )

    def emitir(self, clients, primero=None, llave=""):
        """Avisos en directo hasta que el navegador se vaya. Con None en la cola, se corta."""
        q = queue.Queue()
        q.llave = llave  # de qué móvil es
        clients.add(q)
        self.close_connection = True
        try:
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream")
            self.send_header("Cache-Control", "no-cache")
            self.end_headers()
            self.wfile.write(b": hola\n\n")
            if primero:
                self.wfile.write(f"data: {primero()}\n\n".encode())
            self.wfile.flush()
            while True:
                try:
                    msg = q.get(timeout=2)
                    if msg is None:
                        break
                    msg = "data: " + msg + "\n\n"
                except queue.Empty:
                    msg = ": sigo aqui\n\n"
                self.wfile.write(msg.encode())
                self.wfile.flush()
        except OSError:
            pass
        finally:
            clients.discard(q)
