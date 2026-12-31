"""python -m unittest discover tests"""

import io, json, os, sqlite3, subprocess, sys, tempfile, threading, time, unittest, urllib.error, urllib.request, zipfile
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "programa"))
import nivel20, oficina, sincro, ventana  # noqa: E402

FICHA = """<html><head><meta content='Nara - Personaje para D&amp;D 5' property='og:title'><meta content='https://nivel20.com/images/x.png' property='og:image'></head><body>
<h1>Nara</h1><p>Elfa</p><p>Maga 3</p><p>Nivel 3</p>
<div id='panel-info'><p>Características</p>{ab}<p>Puntos</p><p>17</p><p>Iniciativa</p><p>+3</p><p>Velocidad</p><p>9 metros</p><p>Clase de</p><p>13</p><p>Bonif.</p><p>+2</p>
<p>Tiradas de salvación</p><p>Inteligencia (Int)</p><p>+6</p><p>Ataques</p><p>Daño</p><p>Daga</p><p>+5</p><p>1d4+3</p><p>Habilidades</p><p>Arcanos (Int)</p><p>+6</p><p>Percepción (Sab)</p><p>−1</p></div>
<div id='panel-background'><p><strong>Idiomas</strong>: Común, élfico.</p><p><strong>Alineamiento</strong>: Neutral</p></div>
<div id='panel-magic'><p>CD Salvación</p><p>14</p><p>Bonif. ataque</p><p>+6</p><a data-floating-title="Escudo">Escudo<p>Nv. 1</p></a></div></body></html>""".replace(
    "{ab}", "".join(f"<p>{a}</p><p>+0</p><p>{n}</p>" for a, n in zip(nivel20.ABILS, (8, 16, 12, 18, 9, 11)))
)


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
        out = oficina.docx_to_html(
            oficina.html_to_docx("<h1>Uno</h1><p>Hola <b>ñu</b> &amp; más</p><ul><li>a</li></ul>"), None
        )
        for x in ("<h1>Uno</h1>", "<b>ñu</b>", "&amp;", "<li>a</li>"):
            self.assertIn(x, out)

    def test_excel(self):
        with self.assertRaises(ValueError):
            oficina.xlsx_to_tabs(b"no es un zip")

    def test_excel_real(self):
        ns = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"'
        z = io.BytesIO()
        with zipfile.ZipFile(z, "w") as f:
            f.writestr(
                "xl/workbook.xml",
                f'<workbook {ns}><sheets><sheet name="H" sheetId="1" r:id="r1"/></sheets></workbook>',
            )
            f.writestr(
                "xl/_rels/workbook.xml.rels",
                '<Relationships><Relationship Id="r1" Target="worksheets/a.xml"/></Relationships>',
            )
            f.writestr(
                "xl/styles.xml",
                f'<styleSheet {ns}><cellXfs><xf numFmtId="0"/><xf numFmtId="14"/></cellXfs></styleSheet>',
            )
            f.writestr(
                "xl/worksheets/a.xml",
                f'<worksheet {ns}><sheetData><row><c r="A1"><v>0.125</v></c><c r="B1" s="1"><v>45291</v></c><c r="C1"><f t="shared" ref="C1:C2" si="0">A1*$A$1</f><v>1</v></c></row>'
                '<row><c r="A2"><v>1E-3</v></c><c r="C2"><f t="shared" si="0"/><v>1</v></c></row></sheetData></worksheet>',
            )
        c = {k: v["v"] for k, v in oficina.xlsx_to_tabs(z.getvalue())[0]["cells"].items()}
        self.assertEqual(
            c, {"A1": "0,125", "B1": "31/12/2023", "C1": "=A1*$A$1", "A2": "0,001", "C2": "=A2*$A$1"}
        )

    def test_word_formatos(self):
        x = (
            zipfile.ZipFile(
                io.BytesIO(
                    oficina.html_to_docx(
                        '<blockquote><p>Lee</p></blockquote><ul><li><p>x</p></li></ul><pre>a\nb</pre><p><span style="text-decoration-line: underline line-through">s</span></p>'
                    )
                )
            )
            .read("word/document.xml")
            .decode()
        )
        for k in ('w:val="Quote"', "<w:numPr>", "<w:br/>", "<w:strike/>", '<w:u w:val="single"/>'):
            self.assertIn(k, x)


class Servidor(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        cls.p = subprocess.Popen(
            [sys.executable, str(RAIZ / "programa" / "server.py")],
            env={**os.environ, "TLP_DATOS": cls.tmp.name, "TLP_PUERTO": "5399"},
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        for _ in range(50):
            try:
                cls.pide("/")
                break
            except OSError:
                time.sleep(0.1)

    @classmethod
    def tearDownClass(cls):
        cls.p.terminate()
        cls.p.wait()
        cls.tmp.cleanup()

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
        self.assertEqual(e.exception.code, code)
        e.exception.close()

    def test_campana_completa(self):
        c = json.loads(
            self.pide(
                "/api/campaign", {"campaign": {"name": "Peña"}, "data": {"enc": [{"id": "a"}, {"id": "b"}]}}
            )
        )["id"]
        self.pide(f"/api/e/{c}/enc/a", {"id": "a", "x": 1}, "PUT")
        self.assertEqual(
            [x["id"] for x in json.loads(self.pide(f"/api/all/{c}"))["enc"]], ["a", "b"]
        )  # guardar no cambia el orden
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
        self.falla(400, "/api/sincro", {"carpeta": "C:/no/existe"})
        self.falla(400, "/api/file", b"<svg/>", **{"Content-Type": "image/svg+xml"})
        self.falla(400, "/api/docx-in", b"nada")
        self.falla(400, "/api/abrir", {"url": "file:///C:/Windows/notepad.exe"})


class DosEquipos(unittest.TestCase):
    """El mismo código en dos carpetas de datos, con una «nube» en medio."""

    def setUp(self):
        t = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        self.addCleanup(t.cleanup)
        self.nube, self.avisos = Path(t.name, "nube"), []
        self.nube.mkdir()
        self.pc, self.port = (self.equipo(Path(t.name, n)) for n in ("pc", "portatil"))

    def equipo(self, datos):
        (datos / "archivos").mkdir(parents=True)
        con = sqlite3.connect(datos / "partidas.db")
        self.addCleanup(con.close)
        con.execute(
            "CREATE TABLE ent (c TEXT, coll TEXT, id TEXT, j TEXT, t REAL, PRIMARY KEY (c, coll, id))"
        )
        s = sincro.Sincro(con, threading.RLock(), datos, self.avisos.append)
        s.nombre, s.carpeta = datos.name, str(self.nube)
        return s

    def pon(self, s, id_, valor, t):
        j = None if valor is None else json.dumps({"id": id_, "v": valor})
        with s.con:
            s.con.execute("INSERT OR REPLACE INTO ent VALUES ('x','lore',?,?,?)", (id_, j, t))

    def tiene(self, s):
        q = "SELECT id, j FROM ent WHERE j IS NOT NULL ORDER BY id"
        return {i: json.loads(j)["v"] for i, j in s.con.execute(q)}

    def pasa(self, *equipos):
        for s in equipos:
            with mock.patch.object(sincro, "EQUIPO", s.nombre):
                s.ciclo()
            self.assertEqual(s.error, "")

    def test_ida_y_vuelta(self):
        self.pon(self.pc, "a", 1, 10)
        self.pon(self.pc, "b", 1, 10)
        (self.pc.datos / "archivos" / "foto.png").write_bytes(b"foto")
        self.pasa(self.pc, self.port)
        self.assertEqual(self.tiene(self.port), {"a": 1, "b": 1})
        self.assertEqual((self.port.datos / "archivos" / "foto.png").read_bytes(), b"foto")
        self.pon(self.port, "a", 2, 20)  # en la mesa se cambia uno, se borra otro y se crea un tercero
        self.pon(self.port, "b", None, 20)
        self.pon(self.port, "c", 3, 20)
        self.pon(self.pc, "d", 4, 15)  # y en casa quedó algo sin pasar
        self.pasa(self.port, self.pc, self.port)
        self.assertEqual(self.tiene(self.pc), {"a": 2, "c": 3, "d": 4})
        self.assertEqual(self.tiene(self.port), self.tiene(self.pc))
        self.assertIn({"c": "x", "coll": "lore", "id": "b", "obj": None, "by": ""}, self.avisos)
        self.assertTrue(list((self.pc.datos / "copias").glob("antes-de-sincronizar-*.db")))
        antes = {f: f.stat().st_mtime_ns for f in self.nube.rglob("*.tlp")}
        self.pasa(self.pc, self.port, self.pc)
        self.assertEqual(antes, {f: f.stat().st_mtime_ns for f in self.nube.rglob("*.tlp")})  # sin eco

    def test_archivo_roto_y_sin_carpeta(self):
        self.pon(self.pc, "a", 1, 10)
        self.pasa(self.pc)
        (self.nube / sincro.NOMBRE / "a-medias.tlp").write_bytes(b"\x1f\x8bxx")
        self.port.ciclo()
        self.assertEqual(self.tiene(self.port), {"a": 1})
        self.assertIn("a-medias", self.port.error)
        self.port.carpeta += "-no"
        self.port.ciclo()
        self.assertEqual(self.port.error, "No se encuentra la carpeta")
        self.assertEqual(self.tiene(self.port), {"a": 1})


class Ventana(unittest.TestCase):
    def test_se_apaga_al_cerrar_la_ultima_ventana(self):
        srv = SimpleNamespace(shutdown=lambda: apagado.append(1))
        apagado, ventana.ESPERA = [], 0
        ventana.server.clients.add("ventana")
        t = threading.Thread(target=ventana.cerrar_al_salir, args=(srv,), daemon=True)
        t.start()
        t.join(1.5)
        self.assertFalse(apagado)  # con una ventana abierta, sigue
        ventana.server.clients.clear()
        t.join(5)
        self.assertTrue(apagado)


if __name__ == "__main__":
    unittest.main()
