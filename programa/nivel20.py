"""Lee una ficha pública de D&D 5e de nivel20.com y la convierte en datos."""

import html
import re

ABILS = ["Fue", "Des", "Con", "Int", "Sab", "Car"]


def _text(s):
    s = re.sub(r"(?s)<(script|style|svg|button|form|select).*?</\1>", "", s)
    s = re.sub(r"</?(?:b|strong|i|em|a|small|u)\b[^>]*>", "", s)  # en línea: no parten la frase
    s = html.unescape(re.sub(r"<[^>]+>", "\n", s)).replace("\xa0", " ")
    return re.sub(r"\s*\n\s*", "\n", s).strip()


def _num(s, d=0):
    m = re.search(r"[+-]?\d+", (s or "").replace("−", "-"))
    return int(m[0]) if m else d


def _panel(t, name):
    m = re.search(r"id=['\"]panel-%s['\"]" % name, t)
    if not m:
        return ""
    n = re.search(r"id=['\"]panel-(?!%s)[\w-]+['\"]" % name, t[m.end() :])
    rest = t[m.end() : m.end() + n.start() if n else None]
    return rest[rest.index(">") + 1 : rest.rfind("<") if n else None]


def _between(lines, a, b):
    try:
        i = lines.index(a) + 1
    except ValueError:
        return []
    ends = [lines.index(x, i) for x in b if x in lines[i:]]
    return lines[i : min(ends) if ends else None]


def _floating(p):
    """Entradas con ventana flotante: rasgos y conjuros. Devuelve (posición, nombre, texto)."""
    out = []
    marks = list(re.finditer(r'data-floating-title="([^"]*)"[^>]*>', p))
    for i, m in enumerate(marks):
        end = p.find("</a>", m.end())
        nxt = marks[i + 1].start() if i + 1 < len(marks) else len(p)
        chunk = _text(p[m.end() : min(x for x in (end, nxt) if x > 0)])
        name = html.unescape(m[1]).strip()
        body = re.sub(r"^" + re.escape(name) + r"\s*", "", chunk)
        out.append((m.start(), name, re.sub(r"\n(?=[a-záéíóúñ(,.;:\d])", " ", body)))
    return out


def parse(t):
    t = re.sub(r"(?s)<(script|style|svg).*?</\1>", "", t)
    info = _panel(t, "info")
    lines = _text(info).split("\n")
    if "Tiradas de salvación" not in lines or "Fue" not in lines:
        raise ValueError("Esa página no es una ficha pública de D&D 5e de nivel20")
    ch = {}

    has_title = re.search(r"property=['\"]og:title['\"]", t)
    meta = lambda p: next(
        (
            html.unescape(m[1] or m[2])
            for m in re.finditer(
                r"<meta (?:content=(?:'([^']*)'|\"([^\"]*)\")) property=['\"]og:%s['\"]" % p, t
            )
        ),
        "",
    )
    name = re.sub(r"\s+-\s+(Personaje para )?D&D.*$", "", meta("title"))
    if not name or not has_title:
        m = re.search(r"<title>\s*(.*?)\s*-\s*D&", html.unescape(t), re.S)
        name = m[1] if m else "Sin nombre"
    ch["name"] = name
    img = meta("image")
    if re.match(r"https://nivel20\.com/images/", img):
        ch["img"] = img

    # Cabecera: raza y clases van justo antes de «Nivel N»
    head = _text(t[: t.find("panel-info")]).split("\n")
    li = next((i for i, x in enumerate(head) if re.fullmatch(r"Nivel \d+", x)), None)
    if li:
        ch["level"] = _num(head[li])
        ci = next((i for i in range(li - 1, max(0, li - 8), -1) if re.search(r"\w \d+(,|$)", head[i])), None)
        if ci:
            ch["classes"], ch["race"] = head[ci], head[ci - 1]

    ab = _between(lines, "Características", ["Puntos"])
    ch["ab"] = [_num(ab[ab.index(a) + 2]) if a in ab and len(ab) > ab.index(a) + 2 else 10 for a in ABILS]
    after = lambda label, k=1: (
        lines[lines.index(label) + k] if label in lines and len(lines) > lines.index(label) + k else ""
    )
    ch["hpMax"] = _num(after("Puntos"), 1)
    ch["init"] = _num(after("Iniciativa"))
    ch["ac"] = _num(after("Clase de"), 10)
    ch["prof"] = _num(after("Bonif."), 2)
    sp = re.search(r"([\d.,]+)\s*metros", " ".join(_between(lines, "Velocidad", ["Clase de"])))
    ch["speed"] = (
        sp[1].replace(".", ",") + " m" if sp else f"{_num(after('Velocidad')) * 0.3:g} m".replace(".", ",")
    )

    sv = _between(lines, "Tiradas de salvación", ["Ataques", "Habilidades"])
    ch["saves"] = [next((_num(sv[i + 1]) for i, x in enumerate(sv[:-1]) if f"({a})" in x), 0) for a in ABILS]
    sk = _between(lines, "Habilidades", ["Otras competencias", "Idiomas"])
    ch["skills"] = [
        [re.sub(r"\s*\(\w+\)$", "", x), _num(sk[i + 1])]
        for i, x in enumerate(sk[:-1])
        if re.search(r"\(\w{3}\)$", x)
    ]

    at = _between(lines, "Ataques", ["Habilidades"])
    at = at[at.index("Daño") + 1 :] if "Daño" in at else []
    ch["attacks"] = [
        [at[i - 1], at[i], at[i + 1]]
        for i in range(1, len(at) - 1)
        if re.fullmatch(r"[+-]\d+", at[i]) and re.search(r"\d", at[i + 1])
    ]
    ch["profs"] = [
        x for x in _between(lines, "Otras competencias", ["\0"]) if not x.startswith("Dispones de")
    ]

    bg = _panel(t, "background")
    det, last = {}, None
    for h, p in re.findall(r"(?s)<h\d[^>]*>(.*?)</h\d>|<p(?![^>]*text-muted)[^>]*>(.*?)</p>", bg):
        if h:
            title_ = _text(h).replace("\n", " ")
            last = title_ if title_.startswith(("Rasgo:", "Trasfondo:")) else None
            if last:
                det[last] = ""
            continue
        m = re.match(r"(?s)\s*<strong>(.*?)</strong>\s*[.:]\s*(.*)", p)
        if m:
            last = _text(m[1])
            det[last] = _text(m[2])
        elif last:
            det[last] = (det[last] + "\n" + _text(p)).strip()
    ch["langs"] = det.pop("Idiomas", "").rstrip(".")
    ch["align"] = det.pop("Alineamiento", "")
    ch["lore"] = [[k, v] for k, v in det.items() if v]

    ch["features"] = []
    for _, n, body in _floating(_panel(t, "feats")):
        if n and [n, body] not in ch["features"]:
            ch["features"].append([n, body])
    sense = re.search(r"(?i)visión[^.]{0,20} en la oscuridad", " ".join(n for n, _ in ch["features"]))
    if sense:
        ch["senses"] = "Visión en la oscuridad"

    items = _panel(t, "items")
    ch["gear"] = [
        html.unescape(x).strip()
        for x in re.findall(
            r"(?s)accordion-title'>\s*([^<]*?)\s*</span>(?!\s*<span class='accordion-value)", items
        )
    ]
    i = items.find("Otras posesiones")
    if i > 0:
        ch["loot"] = "\n".join(
            x
            for x in _text(items[i:]).split("\n")[1:]
            if not re.search("^Anota en esta|aún no tiene otras posesiones", x)
        )

    mg = _panel(t, "magic")
    if mg:
        x = _text(mg).split("\n")
        if "Espacios de conjuro" in x:
            s = _between(x, "Espacios de conjuro", ["Listado de conjuros"])
            slots = {
                int(s[i + 2]): _num(s[i])
                for i in range(len(s) - 2)
                if s[i + 1] == "Nivel" and re.fullmatch(r"\d", s[i + 2]) and re.fullmatch(r"\d+|-", s[i])
            }
            ch["slots"] = [slots.get(n, 0) for n in range(1, 10)]
        dc, atk = after_in(x, "CD Salvación"), after_in(x, "Bonif. ataque")
        if dc:
            ch["spellDc"], ch["spellAtk"] = _num(dc), _num(atk)
        sp = {}
        for pos, n, body in _floating(mg):
            lv = re.match(r"Nv\. (\d)", body)
            ready = "button-prepare active" in mg[pos : mg.find("</a>", pos)]
            sp[n] = [int(lv[1]) if lv else 0, n, ready or sp.get(n, [0, 0, False])[2]]
        ch["spells"] = sorted(sp.values(), key=lambda v: (v[0], v[1]))
    return ch


def after_in(lines, label):
    return lines[lines.index(label) + 1] if label in lines[:-1] else ""


if __name__ == "__main__":
    import json, sys

    print(json.dumps(parse(open(sys.argv[1], encoding="utf-8").read()), ensure_ascii=False, indent=1))
