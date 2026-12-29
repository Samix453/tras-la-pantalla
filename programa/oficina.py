"""Word y Excel de ida y vuelta con lo que trae Python."""

import base64
import datetime
import html
import io
import re
import zipfile
from decimal import Decimal
from html.parser import HTMLParser
from xml.etree import ElementTree as ET

W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
R = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"
A = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
S = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
MAX_XML = 200 * 1024 * 1024


def _open(data, what):
    try:
        z = zipfile.ZipFile(io.BytesIO(data))
        if sum(i.file_size for i in z.infolist()) > MAX_XML:
            raise ValueError("Archivo demasiado grande")
        return z
    except zipfile.BadZipFile:
        raise ValueError(f"Ese archivo no es {what}") from None


def _xml(z, name):
    try:
        raw = z.read(name)
    except KeyError:
        return None
    if b"<!DOCTYPE" in raw[:2000]:
        raise ValueError("Archivo no admitido")
    return ET.fromstring(raw)


def _rels(z, name):
    x = _xml(z, name)
    return {} if x is None else {r.get("Id"): r.get("Target") for r in x}


# ---------------------------------------------------------------- Word → HTML
def docx_to_html(data, save_image):
    z = _open(data, "un documento de Word (.docx)")
    doc = _xml(z, "word/document.xml")
    if doc is None:
        raise ValueError("Ese archivo no es un documento de Word (.docx)")
    rels = _rels(z, "word/_rels/document.xml.rels")
    heads = {}
    st = _xml(z, "word/styles.xml")
    for s in st.iter(W + "style") if st is not None else []:
        n = s.find(W + "name")
        m = re.match(
            r"(?i)(?:heading|t[ií]tulo) (\d)|(title)$", n.get(W + "val", "") if n is not None else ""
        )
        if m:
            heads[s.get(W + "styleId")] = min(int(m[1]), 4) if m[1] else 1
    fmt = {}
    num = _xml(z, "word/numbering.xml")
    if num is not None:
        abst = {
            a.get(W + "abstractNumId"): {
                l.get(W + "ilvl"): l.find(W + "numFmt").get(W + "val")
                for l in a.iter(W + "lvl")
                if l.find(W + "numFmt") is not None
            }
            for a in num.iter(W + "abstractNum")
        }
        for n in num.iter(W + "num"):
            fmt[n.get(W + "numId")] = abst.get(n.find(W + "abstractNumId").get(W + "val"), {})
    on = lambda pr, t: (
        pr is not None
        and pr.find(W + t) is not None
        and pr.find(W + t).get(W + "val") not in ("0", "false", "none")
    )
    val = lambda pr, t: (
        pr.find(W + t).get(W + "val") if pr is not None and pr.find(W + t) is not None else None
    )

    def run(r):
        out = ""
        for c in r:
            if c.tag == W + "t":
                out += html.escape(c.text or "")
            elif c.tag == W + "tab":
                out += "&emsp;"
            elif c.tag == W + "br":
                out += '<hr class="salto">' if c.get(W + "type") == "page" else "<br>"
            elif c.tag in (W + "drawing", W + "pict"):
                for b in c.iter(A + "blip"):
                    t = rels.get(b.get(R + "embed"), "")
                    ext = t.rsplit(".", 1)[-1].lower()
                    mime = {
                        "png": "image/png",
                        "jpg": "image/jpeg",
                        "jpeg": "image/jpeg",
                        "gif": "image/gif",
                        "webp": "image/webp",
                    }.get(ext)
                    if mime and "word/" + t in z.namelist():
                        out += f'<img src="{save_image(z.read("word/" + t), mime)}">'
        pr = r.find(W + "rPr")
        if not out or pr is None:
            return out
        for t, h in (("b", "b"), ("i", "i"), ("u", "u"), ("strike", "s")):
            if on(pr, t):
                out = f"<{h}>{out}</{h}>"
        va = val(pr, "vertAlign")
        if va in ("superscript", "subscript"):
            out = f"<{va[:3]}>{out}</{va[:3]}>"
        hl = val(pr, "highlight")
        if hl and hl != "none":
            out = f"<mark>{out}</mark>"
        return out

    def inline(p):
        out = ""
        for c in p:
            if c.tag == W + "r":
                out += run(c)
            elif c.tag == W + "hyperlink":
                u = rels.get(c.get(R + "id"), "")
                t = inline(c)
                out += (
                    f'<a href="{html.escape(u)}">{t}</a>'
                    if u.startswith(("http://", "https://", "mailto:"))
                    else t
                )
            elif c.tag in (W + "ins", W + "smartTag", W + "sdt", W + "sdtContent"):
                out += inline(c)
        return out

    def blocks(parent):
        out, stack = [], []

        def close(n=0):
            while len(stack) > n:
                out.append(f"</{stack.pop()}>")

        for e in parent:
            if e.tag == W + "sdt" and e.find(W + "sdtContent") is not None:
                close()
                out.append(blocks(e.find(W + "sdtContent")))
            elif e.tag == W + "tbl":
                close()
                rows = "".join(
                    "<tr>" + "".join(f"<td>{blocks(c)}</td>" for c in r.findall(W + "tc")) + "</tr>"
                    for r in e.findall(W + "tr")
                )
                out.append(f"<table><tbody>{rows}</tbody></table>")
            elif e.tag == W + "p":
                pr = e.find(W + "pPr")
                t = inline(e)
                np = pr.find(W + "numPr") if pr is not None else None
                h = heads.get(val(pr, "pStyle"))
                if np is not None and not h and val(np, "numId") not in (None, "0"):
                    lv = int(val(np, "ilvl") or 0)
                    tag = "ul" if fmt.get(val(np, "numId"), {}).get(str(lv), "bullet") == "bullet" else "ol"
                    close(lv + 1)
                    if len(stack) == lv + 1 and stack[-1] != tag:
                        close(lv)
                    while len(stack) < lv + 1:
                        stack.append(tag)
                        out.append(f"<{tag}>")
                    out.append(f"<li>{t}</li>")
                    continue
                close()
                al = {"center": "center", "right": "right", "end": "right", "both": "justify"}.get(
                    val(pr, "jc")
                )
                tag = f"h{h}" if h else "p"
                out.append(
                    f"<{tag}" + (f' style="text-align:{al}"' if al else "") + f">{t or '<br>'}</{tag}>"
                )
        close()
        return "".join(out)

    return blocks(doc.find(W + "body"))


# ---------------------------------------------------------------- HTML → Word
BLOCK = {
    "p": None,
    "div": None,
    "h1": "Heading1",
    "h2": "Heading2",
    "h3": "Heading3",
    "h4": "Heading4",
    "blockquote": "Quote",
    "pre": None,
    "summary": "Heading4",
}
CT = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"'


def _hex(c):
    c = (c or "").strip()
    m = re.match(r"rgba?\((\d+),\s*(\d+),\s*(\d+)", c)
    if m:
        return "%02X%02X%02X" % tuple(min(255, int(x)) for x in m.groups())
    m = re.match(r"#([0-9a-fA-F]{6})$", c)
    return m[1].upper() if m else None


def _img_size(b):
    if b[:8] == b"\x89PNG\r\n\x1a\n":
        return int.from_bytes(b[16:20], "big"), int.from_bytes(b[20:24], "big"), "png"
    if b[:3] == b"GIF":
        return int.from_bytes(b[6:8], "little"), int.from_bytes(b[8:10], "little"), "gif"
    if b[:2] == b"\xff\xd8":
        i = 2
        while i + 9 < len(b):
            if b[i] != 0xFF:
                i += 1
                continue
            if 0xC0 <= b[i + 1] <= 0xCF and b[i + 1] not in (0xC4, 0xC8, 0xCC):
                return (
                    int.from_bytes(b[i + 7 : i + 9], "big"),
                    int.from_bytes(b[i + 5 : i + 7], "big"),
                    "jpeg",
                )
            i += 2 + int.from_bytes(b[i + 2 : i + 4], "big")
    return None


class _Doc(HTMLParser):
    def __init__(self, read):
        super().__init__()
        self.read, self.out, self.runs, self.fmt, self.lists = read, [], "", [], []
        self.style, self.jc, self.bullet, self.cells, self.rels, self.media = None, None, None, [], [], []
        self.nums, self.link, self.quote, self.pre = 0, None, 0, 0

    def flush(self, force=False):
        if self.runs or force:
            pp = f'<w:pStyle w:val="{self.style}"/>' if self.style else ""
            if self.bullet:
                pp += f'<w:numPr><w:ilvl w:val="{self.bullet[0]}"/><w:numId w:val="{self.bullet[1]}"/></w:numPr>'
            if self.jc:
                pp += f'<w:jc w:val="{self.jc}"/>'
            self.emit(f"<w:p><w:pPr>{pp}</w:pPr>{self.runs}</w:p>")
            self.bullet = None
        self.runs = ""

    def emit(self, x):
        (self.cells[-1] if self.cells else self.out).append(x)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        css = dict(
            (k.strip(), v.strip())
            for k, _, v in (x.partition(":") for x in a.get("style", "").split(";"))
            if v
        )
        if tag in BLOCK:
            self.flush()
            self.quote += tag == "blockquote"
            self.pre += tag == "pre"
            self.style = BLOCK[tag] or ("Quote" if self.quote else None)
            self.jc = {"center": "center", "right": "right", "justify": "both"}.get(css.get("text-align"))
        elif tag in ("ul", "ol"):
            self.flush()
            self.nums += 1
            self.lists.append((tag, 1 if tag == "ul" else 1 + self.nums))
        elif tag == "li":
            self.flush()
            self.style = None
            if self.lists:
                self.bullet = (min(len(self.lists) - 1, 8), self.lists[-1][1])
        elif tag == "table":
            self.flush()
            self.emit(
                '<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>'
                + "".join(
                    f'<w:{s} w:val="single" w:sz="4" w:color="999999"/>'
                    for s in ("top", "left", "bottom", "right", "insideH", "insideV")
                )
                + "</w:tblBorders></w:tblPr><w:tblGrid/>"
            )
        elif tag == "tr":
            self.emit("<w:tr>")
        elif tag in ("td", "th"):
            self.cells.append([])
            self.style = None
        elif tag == "br":
            self.runs += "<w:r><w:br/></w:r>"
        elif tag == "hr":
            self.flush()
            self.emit(
                '<w:p><w:r><w:br w:type="page"/></w:r></w:p>'
                if "salto" in a.get("class", "")
                else '<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="6" w:color="999999"/></w:pBdr></w:pPr></w:p>'
            )
        elif tag == "img":
            self.image(a.get("src", ""))
        elif tag == "input":
            self.runs += self.run("☒ " if "checked" in a else "☐ ")
        else:
            f = {
                "b": "<w:b/>",
                "strong": "<w:b/>",
                "i": "<w:i/>",
                "em": "<w:i/>",
                "u": '<w:u w:val="single"/>',
                "s": "<w:strike/>",
                "strike": "<w:strike/>",
                "del": "<w:strike/>",
                "sup": '<w:vertAlign w:val="superscript"/>',
                "sub": '<w:vertAlign w:val="subscript"/>',
                "mark": '<w:highlight w:val="yellow"/>',
            }.get(tag, "")
            col = _hex(css.get("color") or a.get("color"))
            if col:
                f += f'<w:color w:val="{col}"/>'
            if css.get("font-weight") in ("bold", "700"):
                f += "<w:b/>"
            if css.get("font-style") == "italic":
                f += "<w:i/>"
            deco = css.get("text-decoration-line", "") + css.get("text-decoration", "")
            if "underline" in deco:
                f += '<w:u w:val="single"/>'
            if "line-through" in deco:
                f += "<w:strike/>"
            if css.get("background-color") not in (None, "transparent", "inherit"):
                f += '<w:highlight w:val="yellow"/>'
            if tag == "a" and re.match(r"https?://|mailto:", a.get("href") or ""):
                self.link = a["href"]
            self.fmt.append((tag, f))

    def handle_endtag(self, tag):
        if tag in BLOCK:
            self.flush()
            self.jc = None
            self.quote -= tag == "blockquote" and self.quote > 0
            self.pre -= tag == "pre" and self.pre > 0
            self.style = "Quote" if self.quote else None
        elif tag in ("ul", "ol"):
            self.flush()
            self.lists and self.lists.pop()
        elif tag == "li":
            self.flush()
            self.bullet = None
        elif tag in ("td", "th") and self.cells:
            self.flush()
            c = "".join(self.cells.pop())
            self.emit(
                f'<w:tc><w:tcPr><w:tcW w:w="0" w:type="auto"/></w:tcPr>{c if c.endswith("</w:p>") else c + "<w:p/>"}</w:tc>'
            )
        elif tag == "tr":
            self.emit("</w:tr>")
        elif tag == "table":
            self.emit("</w:tbl><w:p/>")
        else:
            if tag == "a":
                self.link = None
            for i in range(len(self.fmt) - 1, -1, -1):
                if self.fmt[i][0] == tag:
                    del self.fmt[i]
                    break

    def run(self, t):
        order = ["b", "i", "strike", "color", "highlight", "u", "vertAlign"]
        fs = {re.match(r"<w:(\w+)", x)[1]: x for _, f in self.fmt for x in re.findall(r"<w:[^>]+/>", f)}
        pr = "".join(fs[k] for k in order if k in fs)
        r = f'<w:r><w:rPr>{pr}</w:rPr><w:t xml:space="preserve">{html.escape(t, False)}</w:t></w:r>'
        if self.link:
            self.rels.append(("hyperlink", self.link))
            r = f'<w:hyperlink r:id="rId{len(self.rels) + 10}">{r}</w:hyperlink>'
        return r

    def handle_data(self, d):
        if self.pre:
            self.runs += "<w:r><w:br/></w:r>".join(
                self.run(x) for x in re.sub(r"[\x00-\x08\x0b-\x1f]", "", d).split("\n")
            )
            return
        d = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\u200b]", "", re.sub(r"[ \t\r\n]+", " ", d))
        if d.strip() or (d and self.runs):
            self.runs += self.run(d)

    def image(self, src):
        b = (
            self.read(src)
            if src.startswith("/")
            else (base64.b64decode(src.split(",", 1)[1]) if src.startswith("data:image/") else None)
        )
        s = b and _img_size(b)
        if not s:
            return
        w, h, ext = s
        k = min(1, 600 / max(w, 1))
        cx, cy = int(w * k * 9525), int(h * k * 9525)
        self.media.append((b, ext))
        n = len(self.media)
        self.rels.append(("image", f"media/image{n}.{ext}"))
        rid = len(self.rels) + 10
        self.runs += f'<w:r><w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><wp:extent cx="{cx}" cy="{cy}"/><wp:docPr id="{n}" name="Imagen {n}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="{n}" name="Imagen {n}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId{rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="{cx}" cy="{cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>'


def html_to_docx(src, read=lambda u: None):
    p = _Doc(read)
    p.feed(src)
    p.close()
    p.flush()
    body = "".join(p.out)
    lvl = lambda f, t: "".join(
        f'<w:lvl w:ilvl="{i}"><w:start w:val="1"/><w:numFmt w:val="{f}"/><w:lvlText w:val="{t or f"%{i + 1}."}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="{(i + 1) * 500}" w:hanging="300"/></w:pPr></w:lvl>'
        for i in range(9)
    )
    nums = '<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>' + "".join(
        f'<w:num w:numId="{n + 1}"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>'
        for n in range(1, p.nums + 1)
    )
    style = lambda i, n, sz: (
        f'<w:style w:type="paragraph" w:styleId="{i}"><w:name w:val="{n}"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="80"/></w:pPr><w:rPr><w:b/><w:sz w:val="{sz}"/></w:rPr></w:style>'
    )
    parts = {
        "[Content_Types].xml": CT
        + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="gif" ContentType="image/gif"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/></Types>',
        "_rels/.rels": CT
        + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
        "word/_rels/document.xml.rels": CT
        + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>'
        + "".join(
            f'<Relationship Id="rId{i + 11}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/{k}" Target="{html.escape(u)}"'
            + (' TargetMode="External"' if k == "hyperlink" else "")
            + "/>"
            for i, (k, u) in enumerate(p.rels)
        )
        + "</Relationships>",
        "word/styles.xml": CT
        + f'<w:styles {NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="24"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>'
        + style("Heading1", "heading 1", 44)
        + style("Heading2", "heading 2", 34)
        + style("Heading3", "heading 3", 28)
        + style("Heading4", "heading 4", 24)
        + '<w:style w:type="paragraph" w:styleId="Quote"><w:name w:val="Quote"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="500" w:right="500"/></w:pPr><w:rPr><w:i/></w:rPr></w:style></w:styles>',
        "word/numbering.xml": CT
        + f'<w:numbering {NS}><w:abstractNum w:abstractNumId="0">{lvl("bullet", "•")}</w:abstractNum><w:abstractNum w:abstractNumId="1">{lvl("decimal", "")}</w:abstractNum>{nums}</w:numbering>',
        "word/document.xml": CT
        + f'<w:document {NS}><w:body>{body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="700" w:footer="700" w:gutter="0"/></w:sectPr></w:body></w:document>',
    }
    ET.fromstring(parts["word/document.xml"])  # si no es XML válido, mejor fallar aquí que en Word
    return _zip(parts, {f"word/media/image{i + 1}.{e}": b for i, (b, e) in enumerate(p.media)})


def _zip(parts, binary=()):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        for k, v in parts.items():
            z.writestr(k, v)
        for k in binary:
            z.writestr(k, binary[k])
    return buf.getvalue()


# ---------------------------------------------------------------- Excel
def _col(n):
    s = ""
    n += 1
    while n:
        n, r = divmod(n - 1, 26)
        s = chr(65 + r) + s
    return s


def _ref(r):
    m = re.match(r"([A-Z]+)(\d+)", r)
    c = 0
    for ch in m[1]:
        c = c * 26 + ord(ch) - 64
    return int(m[2]) - 1, c - 1


def _move(f, dr, dk):
    """Desplaza las referencias relativas de una fórmula de Excel."""

    def one(m):
        if m[1] or not m[3]:
            return m[0]
        k = _ref(m[3].upper() + "1")[1] + (0 if m[2] else dk)
        r = int(m[5]) + (0 if m[4] else dr)
        if k < 0 or r < 1:
            return "#REF!"
        return m[2] + _col(k) + m[4] + str(r)

    return re.sub(r'("(?:[^"]|"")*"|\'[^\']+\'!)|(?<![\w.$])(\$?)([A-Za-z]{1,3})(\$?)(\d+)(?![\w(!])', one, f)


def xlsx_to_tabs(data):
    """Cada pestaña: {name, cells: {"A1": {v, b, i, c, bg, al, f}}, cols: {n: ancho}}."""
    z = _open(data, "una hoja de Excel (.xlsx)")
    wb = _xml(z, "xl/workbook.xml")
    if wb is None:
        raise ValueError("Ese archivo no es una hoja de Excel (.xlsx)")
    rels = _rels(z, "xl/_rels/workbook.xml.rels")
    text = lambda e: "".join(t.text or "" for t in e.iter(S + "t"))
    ss = _xml(z, "xl/sharedStrings.xml")
    shared = [text(si) for si in ss.findall(S + "si")] if ss is not None else []
    dates, styles, st = set(), [], _xml(z, "xl/styles.xml")
    if st is not None:
        color = lambda e: "#" + e.get("rgb")[-6:] if e is not None and e.get("rgb") else None
        fonts = [
            {
                "b": f.find(S + "b") is not None,
                "i": f.find(S + "i") is not None,
                "c": color(f.find(S + "color")),
            }
            for f in st.findall(f"{S}fonts/{S}font")
        ]
        fills = [color(f.find(f"{S}patternFill/{S}fgColor")) for f in st.findall(f"{S}fills/{S}fill")]
        codes = {n.get("numFmtId"): n.get("formatCode", "") for n in st.iter(S + "numFmt")}
        for x in st.findall(f"{S}cellXfs/{S}xf"):
            d = {k: v for k, v in (fonts[int(x.get("fontId", 0))] if fonts else {}).items() if v}
            if d.get("c") == "#000000":
                d.pop("c")
            bg = fills[int(x.get("fillId", 0))] if fills else None
            if bg and bg != "#000000":
                d["bg"] = bg
            al = x.find(S + "alignment")
            if al is not None and al.get("horizontal") in ("center", "right", "left"):
                d["al"] = al.get("horizontal")
            code = codes.get(x.get("numFmtId"), "")
            if x.get("numFmtId") in ("9", "10") or "%" in code:
                d["f"] = "%"
            elif "po" in code:
                d["f"] = "po"
            elif x.get("numFmtId") in ("2", "4"):
                d["f"] = "0.00"
            if x.get("numFmtId") in ("14", "15", "16", "17", "22") or re.search(
                r"[dy]", re.sub(r'"[^"]*"|\[[^\]]*\]|\\.', "", code), re.I
            ):
                dates.add(len(styles))
            styles.append(d)
    tabs = []
    for sh in wb.iter(S + "sheet"):
        t = rels.get(sh.get(R + "id"), "")
        ws = _xml(z, t.lstrip("/") if t.startswith("/") else "xl/" + t)
        if ws is None:
            continue
        cells, cols, master = {}, {}, {}
        for c in ws.iter(S + "col"):
            if c.get("width"):
                for n in range(int(c.get("min")), min(int(c.get("max")), 60) + 1):
                    cols[str(n - 1)] = max(40, round(float(c.get("width")) * 8))
        for c in ws.iter(S + "c"):
            r, k = _ref(c.get("r"))
            if r >= 2000 or k >= 78:
                continue
            f, v = c.find(S + "f"), c.find(S + "v")
            if f is not None and f.text:
                val = "=" + f.text
                if f.get("t") == "shared":
                    master[f.get("si")] = (f.text, r, k)
            elif f is not None and f.get("si") in master:  # Excel guarda una vez la fórmula arrastrada
                t0, r0, k0 = master[f.get("si")]
                val = "=" + _move(t0, r - r0, k - k0)
            elif c.get("t") == "s":
                val = shared[int(v.text)] if v is not None else ""
            elif c.get("t") == "inlineStr":
                val = text(c)
            elif c.get("t") == "b":
                val = "VERDADERO" if v is not None and v.text == "1" else "FALSO"
            elif v is not None and v.text and c.get("t", "n") == "n":
                n = float(v.text)
                if int(c.get("s", 0)) in dates and 0 < n < 2958466:
                    val = (datetime.date(1899, 12, 30) + datetime.timedelta(days=int(n))).strftime("%d/%m/%Y")
                else:
                    val = format(Decimal(f"{n:.15g}"), "f").replace(".", ",")
            else:
                val = v.text if v is not None and v.text else ""
            sty = styles[int(c.get("s", 0))] if styles else {}
            if val != "" or "bg" in sty:
                cells[c.get("r")] = {"v": val, **sty}
        tabs.append({"name": sh.get("name"), "cells": cells, "cols": cols})
    return tabs or [{"name": "Hoja 1", "cells": {}, "cols": {}}]


def tabs_to_xlsx(tabs):
    fonts, fills, xfs = (
        ['<font><sz val="11"/><name val="Calibri"/></font>'],
        [
            '<fill><patternFill patternType="none"/></fill>',
            '<fill><patternFill patternType="gray125"/></fill>',
        ],
        ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>'],
    )
    esc = lambda s: html.escape(re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", str(s)))

    def idx(lst, x):
        if x not in lst:
            lst.append(x)
        return lst.index(x)

    def style(c):
        col, bg = _hex(c.get("c")), _hex(c.get("bg"))
        fo = idx(
            fonts,
            "<font>"
            + ("<b/>" if c.get("b") else "")
            + ("<i/>" if c.get("i") else "")
            + '<sz val="11"/>'
            + (f'<color rgb="FF{col}"/>' if col else "")
            + '<name val="Calibri"/></font>',
        )
        fi = (
            idx(fills, f'<fill><patternFill patternType="solid"><fgColor rgb="FF{bg}"/></patternFill></fill>')
            if bg
            else 0
        )
        nf = {"%": 9, "0.00": 2, "po": 164}.get(c.get("f"), 0)
        al = f'<alignment horizontal="{c["al"]}"/>' if c.get("al") in ("left", "center", "right") else ""
        return idx(
            xfs,
            f'<xf numFmtId="{nf}" fontId="{fo}" fillId="{fi}" borderId="0" applyFont="1" applyFill="1" applyNumberFormat="1" applyAlignment="1">{al}</xf>',
        )

    parts, names = {}, []
    for n, t in enumerate(tabs, 1):
        rows = {}
        for ref, c in t.get("cells", {}).items():
            if re.fullmatch(r"[A-Z]{1,2}\d{1,5}", ref):
                r, k = _ref(ref)
                rows.setdefault(r, {})[k] = c
        x = ""
        for r in sorted(rows):
            x += f'<row r="{r + 1}">'
            for k in sorted(rows[r]):
                c = rows[r][k]
                v = c.get("v", "")
                a = f'r="{_col(k)}{r + 1}" s="{style(c)}"'
                res = c.get("r")
                if str(v).startswith("=") and c.get("x"):
                    x += (
                        f"<c {a}"
                        + (' t="str"' if isinstance(res, str) else "")
                        + f"><f>{esc(c['x'])}</f><v>{esc(res if res is not None else '')}</v></c>"
                    )
                elif isinstance(res, (int, float)) and not isinstance(res, bool):
                    x += f"<c {a}><v>{res}</v></c>"
                elif v == "" and res in (None, ""):
                    x += f"<c {a}/>"
                else:
                    x += f'<c {a} t="inlineStr"><is><t xml:space="preserve">{esc(res if res not in (None, "") else v)}</t></is></c>'
            x += "</row>"
        cols = "".join(
            f'<col min="{int(k) + 1}" max="{int(k) + 1}" width="{w / 8:.1f}" customWidth="1"/>'
            for k, w in sorted(t.get("cols", {}).items(), key=lambda i: int(i[0]))
        )
        parts[f"xl/worksheets/sheet{n}.xml"] = (
            CT
            + f'<worksheet xmlns="{S[1:-1]}">'
            + (f"<cols>{cols}</cols>" if cols else "")
            + f"<sheetData>{x}</sheetData></worksheet>"
        )
        name = re.sub(r"[\\/*?:\[\]]", " ", t.get("name") or "")[:28].strip() or f"Hoja {n}"
        while name.lower() in [q.lower() for q in names]:
            name = name[:28] + str(n)
        names.append(name)
    N = range(1, len(names) + 1)
    parts["xl/styles.xml"] = (
        CT
        + f'<styleSheet xmlns="{S[1:-1]}"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.## &quot;po&quot;"/></numFmts><fonts count="{len(fonts)}">{"".join(fonts)}</fonts><fills count="{len(fills)}">{"".join(fills)}</fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="{len(xfs)}">{"".join(xfs)}</cellXfs></styleSheet>'
    )
    parts["xl/workbook.xml"] = (
        CT
        + f'<workbook xmlns="{S[1:-1]}" xmlns:r="{R[1:-1]}"><sheets>'
        + "".join(f'<sheet name="{esc(names[n - 1])}" sheetId="{n}" r:id="rId{n}"/>' for n in N)
        + "</sheets></workbook>"
    )
    parts["xl/_rels/workbook.xml.rels"] = (
        CT
        + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        + "".join(
            f'<Relationship Id="rId{n}" Type="{R[1:-1]}/worksheet" Target="worksheets/sheet{n}.xml"/>'
            for n in N
        )
        + f'<Relationship Id="rId{len(names) + 1}" Type="{R[1:-1]}/styles" Target="styles.xml"/></Relationships>'
    )
    parts["_rels/.rels"] = (
        CT
        + f'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="{R[1:-1]}/officeDocument" Target="xl/workbook.xml"/></Relationships>'
    )
    parts["[Content_Types].xml"] = (
        CT
        + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
        + "".join(
            f'<Override PartName="/xl/worksheets/sheet{n}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
            for n in N
        )
        + "</Types>"
    )
    return _zip(parts)
