"""python -m unittest discover tests"""
import io, json, os, subprocess, sys, tempfile, time, unittest, urllib.error, urllib.request, zipfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ))
import nivel20, oficina  # noqa: E402

FICHA = """<html><head><meta content='Nara - Personaje para D&amp;D 5' property='og:title'><meta content='https://nivel20.com/images/x.png' property='og:image'></head><body>
<h1>Nara</h1><p>Elfa</p><p>Maga 3</p><p>Nivel 3</p>
<div id='panel-info'><p>Características</p>{ab}<p>Puntos</p><p>17</p><p>Iniciativa</p><p>+3</p><p>Velocidad</p><p>9 metros</p><p>Clase de</p><p>13</p><p>Bonif.</p><p>+2</p>
<p>Tiradas de salvación</p><p>Inteligencia (Int)</p><p>+6</p><p>Ataques</p><p>Daño</p><p>Daga</p><p>+5</p><p>1d4+3</p><p>Habilidades</p><p>Arcanos (Int)</p><p>+6</p><p>Percepción (Sab)</p><p>−1</p></div>
<div id='panel-background'><p><strong>Idiomas</strong>: Común, élfico.</p><p><strong>Alineamiento</strong>: Neutral</p></div>
<div id='panel-magic'><p>CD Salvación</p><p>14</p><p>Bonif. ataque</p><p>+6</p><a data-floating-title="Escudo">Escudo<p>Nv. 1</p></a></div></body></html>""".replace(
    "{ab}", "".join(f"<p>{a}</p><p>+0</p><p>{n}</p>" for a, n in zip(nivel20.ABILS, (8, 16, 12, 18, 9, 11))))


class Nivel20(unittest.TestCase):
    def test_ficha(self):
        c = nivel20.parse(FICHA)
        self.assertEqual((c["name"], c["level"], c["classes"], c["race"]), ("Nara", 3, "Maga 3", "Elfa"))
        self.assertEqual((c["hpMax"], c["ac"], c["init"], c["speed"]), (17, 13, 3, "9 m"))
        self.assertEqual(c["ab"], [8, 16, 12, 18, 9, 11])
        self.assertEqual(c["skills"], [["Arcanos", 6], ["Percepción", -1]])
        self.assertEqual(c["attacks"], [["Daga", "+5", "1d4+3"]])
        self.assertEqual((c["spellDc"], c["spells"]), (14, [[1, "Escudo", False]]))

    def test_no_es_ficha(self):
        with self.assertRaises(ValueError):
            nivel20.parse("<html><body>Inicia sesión</body></html>")


class Oficina(unittest.TestCase):
    def test_word(self):
        out = oficina.docx_to_html(oficina.html_to_docx("<h1>Uno</h1><p>Hola <b>ñu</b> &amp; más</p><ul><li>a</li></ul>"), None)
        for x in ("<h1>Uno</h1>", "<b>ñu</b>", "&amp;", "<li>a</li>"):
            self.assertIn(x, out)

    def test_excel(self):
        with self.assertRaises(ValueError):
            oficina.xlsx_to_tabs(b"no es un zip")


class Servidor(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        cls.p = subprocess.Popen([sys.executable, str(RAIZ / "server.py"), "--sin-navegador"], env={**os.environ, "TLP_DATOS": cls.tmp.name, "TLP_PUERTO": "5399"}, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(50):
            try:
                cls.pide("/"); break
            except OSError:
                time.sleep(.1)

    @classmethod
    def tearDownClass(cls):
        cls.p.terminate(); cls.p.wait(); cls.tmp.cleanup()

    @staticmethod
    def pide(path, data=None, method=None, **headers):
        if isinstance(data, (dict, list)):
            data = json.dumps(data).encode()
        r = urllib.request.Request("http://127.0.0.1:5399" + path, data=data, method=method, headers=headers)
        with urllib.request.urlopen(r, timeout=10) as f:
            return f.read()

    def falla(self, code, *a, **k):
        with self.assertRaises(urllib.error.HTTPError) as e:
            self.pide(*a, **k)
        self.assertEqual(e.exception.code, code); e.exception.close()

    def test_campana_completa(self):
        c = json.loads(self.pide("/api/campaign", {"campaign": {"name": "Peña"}, "data": {"enc": [{"id": "a"}, {"id": "b"}]}}))["id"]
        self.pide(f"/api/e/{c}/enc/a", {"id": "a", "x": 1}, "PUT")
        self.assertEqual([x["id"] for x in json.loads(self.pide(f"/api/all/{c}"))["enc"]], ["a", "b"])  # guardar no cambia el orden
        z = self.pide(f"/api/export/{c}")
        n = json.loads(self.pide("/api/import", z))["id"]
        self.assertNotEqual(n, c)
        self.assertEqual(json.loads(self.pide(f"/api/all/{n}"))["enc"][0]["x"], 1)
        self.pide(f"/api/e/_/campaigns/{c}", method="DELETE")
        self.assertEqual(json.loads(self.pide(f"/api/all/{c}")), {})

    def test_solo_desde_aqui(self):
        self.falla(403, "/api/all/_", Origin="https://malo.example")
        self.falla(403, "/api/all/_", Host="malo.example")
        self.falla(404, "/../server.py")
        self.falla(404, "/archivos/..%2fpartidas.db")

    def test_entradas_malas(self):
        self.falla(400, "/api/e/x/enc/a", {"id": "otro"}, "PUT")
        self.falla(400, "/api/nivel20", {"url": "https://malo.example/characters/1"})
        self.falla(400, "/api/google", {"url": "https://malo.example"})
        self.falla(400, "/api/import", b"nada")
        self.falla(400, "/api/file", b"<svg/>", **{"Content-Type": "image/svg+xml"})
        self.falla(400, "/api/docx-in", b"nada")


if __name__ == "__main__":
    unittest.main()
