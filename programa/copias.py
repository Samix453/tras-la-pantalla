"""Copias de la base de datos en `datos/copias/` y vuelta atrás de una partida.

Las imágenes no hacen falta en cada copia: la app nunca las borra de `datos/archivos/`.
"""

import json, os, re, sqlite3, time
from contextlib import closing


def guardar(con, carpeta, grupo, fecha="%Y-%m-%d-%H%M%S"):
    """Quedan las diez últimas de cada grupo. Si esa ya existe, no se toca."""
    carpeta.mkdir(exist_ok=True)
    f = carpeta / f"{grupo}-{time.strftime(fecha)}.db"
    if f.exists():
        return
    tmp = f.with_suffix(".tmp")
    tmp.unlink(missing_ok=True)
    with closing(sqlite3.connect(tmp)) as dst:
        con.backup(dst)
    os.replace(tmp, f)
    for vieja in sorted(carpeta.glob(grupo + "-*.db"))[:-10]:
        vieja.unlink()


def leer(f, c):
    """Lo que una copia tiene de una partida («_»: la lista de partidas y lo común a todas)."""
    with closing(sqlite3.connect(f.resolve().as_uri() + "?mode=ro", uri=True)) as con:
        q = "SELECT coll, id, j FROM ent WHERE c=? AND j IS NOT NULL ORDER BY rowid"
        return {(coll, id_): j for coll, id_, j in con.execute(q, (c,))}


def lista(carpeta):
    out = []
    for f in carpeta.glob("*.db"):
        try:
            partidas = [json.loads(j) for (coll, _), j in leer(f, "_").items() if coll == "campaigns"]
        except sqlite3.Error:  # una copia dañada no esconde las demás
            continue
        out.append(
            {
                "archivo": f.name,
                "hora": f.stat().st_mtime,
                "motivo": re.sub(r"-[\d-]+\.db$", "", f.name).replace("-", " "),
                "partidas": [{"id": p["id"], "name": p["name"]} for p in partidas],
            }
        )
    return sorted((x for x in out if x["partidas"]), key=lambda x: -x["hora"])


def restaurar(con, lock, carpeta, archivo, c):
    """Deja la partida como en la copia y devuelve los cambios. Antes guarda lo que hay ahora."""
    f = carpeta / archivo
    if not re.fullmatch(r"[\w-]+\.db", archivo) or not f.is_file():
        raise ValueError("Esa copia ya no existe")
    comun, partida = leer(f, "_"), leer(f, c)
    ficha = comun.get(("campaigns", c))
    if not ficha:
        raise ValueError("Esa partida no está en la copia")
    texto = "".join(partida.values())
    with lock:
        hay = {
            (x, coll, id_): j
            for x, coll, id_, j in con.execute("SELECT c, coll, id, j FROM ent WHERE c IN ('_', ?)", (c,))
        }
        pon = {(c, *k): j for k, j in partida.items()} | {("_", "campaigns", c): ficha}
        for (coll, id_), j in comun.items():  # criaturas y objetos propios que usa y ya no están
            if coll in ("creatures", "items", "tables") and id_ in texto and not hay.get(("_", coll, id_)):
                pon["_", coll, id_] = j
        for k, j in hay.items():  # lo creado después de la copia
            if k[0] == c and j is not None:
                pon.setdefault(k)
        cambios = [(*k, j) for k, j in pon.items() if hay.get(k) != j]
        if cambios:
            guardar(con, carpeta, "antes-de-volver-atrás")
            with con:  # con fecha de ahora: así también gana en el otro equipo
                con.executemany(
                    "INSERT INTO ent VALUES (?,?,?,?,?) ON CONFLICT DO UPDATE SET j=excluded.j, t=MAX(excluded.t, t + 0.001)",
                    [(*x, time.time()) for x in cambios],
                )
    return cambios
