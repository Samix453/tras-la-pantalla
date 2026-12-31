# Guía del código

App de escritorio para dirigir D&D 5e. Un servidor local en Python (solo biblioteca estándar) y una interfaz en JavaScript y CSS normales. **No hay compilación ni dependencias**: guardas un archivo, pulsas F5 en la app y ya se ve. Si cambias Python, cierra la app y ábrela otra vez.

## Dónde está cada cosa

### Aspecto (`programa/web/`)

| Para cambiar | Edita |
| --- | --- |
| Colores de los temas, letras, tamaño | `js/temas.js` (`TEMAS`, `TITULOS`, `TEXTOS`, `DEF`) |
| Títulos, enlaces, base de la página | `css/base.css` |
| Botones, campos, pestañas | `css/controles.css` |
| Iconos | `js/nucleo/iconos.js` (`P`) |
| Menú lateral | `css/menu.css` + `js/app.js` |
| Lista a la izquierda y detalle; ancho de la columna (`--ancho`) | `css/lista.css` + `js/lista.js` |
| Ventanas, avisos, menús «···» | `css/ventanas.css` + `js/nucleo/ventanas.js` |
| Pantallas estrechas e impresión | `css/pantallas-pequenas.css` |

`css/app.css` solo ordena los demás: lo de abajo gana.

### Pantallas

| Pantalla | JavaScript | CSS |
| --- | --- | --- |
| Portada | `campanas.js`, `aventura.js` (la de ejemplo), `sincro.js` y `copias.js` (sus ventanas) | `portada.css` |
| Mesa | `mesa.js` | `mesa.css` |
| Mapa | `mapa.js` (manejo), `lamina.js` (dibujo), `objetos.js` (casas, muebles y árboles) | `mapa-conexiones.css` |
| Personajes | `personajes.js` | `ficha.css` |
| Mundo y Documentos | `mundo.js`, `vinculos.js`, `editor.js` | `editor.css` |
| Conexiones | `grafo.js` | `mapa-conexiones.css` |
| Hojas | `hojas.js`, `formulas.js` | `hojas.css` |
| Bestiario | `criaturas.js` | `ficha.css` |
| Arsenal, Conjuros, Reglas, Azar | `compendio.js`; textos en `reglas.js` y `azar.js` | `consulta.css` |
| Dados | `dados.js` | `dados.css` |
| Ventana y enlace de los jugadores | `vista.js` (qué ven), `jugadores.js` (cómo se ve), `movil.js` (personaje, ficha, dados y mover la figura), `pedidos.js` (qué se les acepta), `publicar.js` (el enlace), `../jugadores.html` | `jugadores.css` |
| App de bolsillo (ideas desde la calle) | `../bolsillo/`: `bolsillo.js` (pantalla), `ideas.js` (qué guarda), `nube.js` (Dropbox), `sw.js` (abrir sin cobertura) | `../bolsillo/bolsillo.css` |

Para añadir un mueble o un tejado: una línea en `OBJETOS` (medidas y colores), su dibujo en `PINTA` y su sitio en `PRESETS`, todo en `objetos.js`.

### Lo común

Las pantallas importan de `js/nucleo.js`, que reúne `js/nucleo/`: `basico` (crear elementos con `h`), `iconos`, `datos` (`list`, `get`, `save`, `add`, `del`), `ventanas`, `html` (limpieza de lo que viene de fuera) y `referencias` (enlaces y buscador).

### Python (`programa/`)

`ventana.py` abre la app y la apaga al cerrar · `server.py` guarda y sirve · `jugadores.py` sirve el enlace de los jugadores, en el puerto siguiente · `red.py` tiene lo común a los dos · `sincro.py` pasa las partidas entre equipos por una carpeta en la nube · `copias.py` guarda copias y vuelve a ellas · `nivel20.py` lee fichas · `oficina.py` lee y escribe Word y Excel · `acceso.py` crea el icono del escritorio.

## Reglas de diseño

1. **No repetir información**: si un dato ya se ve en la pantalla, no se pone otra vez.
2. **Texto mínimo**: ni explicaciones ni subtítulos. Un botón de icono lleva su nombre en `title` (usa `ib()`).
3. Colores siempre con variables: `--fondo --panel --panel2 --raya --tinta --tinta2 --viva --mal`. `--viva` es lo que se toca y la vida; `--mal`, el daño y el peligro. Letras: `--titulo` y `--texto`.
4. En pantallas anchas el contenido va centrado. Mira 1920 y 1280 de ancho.
5. Lo que no deben ver los jugadores (niebla, fichas ocultas) se quita en `vista.js`; el mapa sale hacia el enlace como una imagen ya recortada por la niebla (`publicar.js`). Todo dato nuevo para los jugadores pasa por `vista.js`, y se añade a su prueba en `pruebas.html`. Al servidor del enlace (`jugadores.py`) no se le da acceso a la base de datos.
6. Un móvil nunca guarda: pide (`movil.js`), `jugadores.py` pone de qué personaje viene y la app del máster lo comprueba y lo hace (`pedidos.js`). Una acción nueva se añade en `HACER`, con su prueba. Si el móvil usa un módulo nuevo, va también en `CODIGO` (`jugadores.py`).
7. La app de bolsillo es una web sin servidor (GitHub Pages): no puede usar `/api`. Es un equipo más de `sincro.py`: escribe solo su `.tlp`, con las mismas filas. Rutas siempre relativas.

## Probar

Con datos aparte, para no tocar las partidas de verdad (PowerShell):

```powershell
$env:TLP_DATOS="$env:TEMP\tlp"; $env:TLP_PUERTO=5330; $env:TLP_RED="127.0.0.1"; python programa/server.py
```

- Python: `python -m unittest discover tests`
- JavaScript: abre `http://127.0.0.1:5330/pruebas.html`; debe decir «Todo bien».

Formato, si tienes las herramientas: `prettier --write programa/web` y `ruff format --line-length 110`.

**No toques `datos/`**: son las partidas del usuario.
