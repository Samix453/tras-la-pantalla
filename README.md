# Tras la Pantalla

La pantalla del máster para D&D 5e: mesa y combate, mapas, fichas de nivel20, mundo, documentos, hojas de cálculo y consulta. Funciona sin internet; tus partidas se quedan en tu equipo.

## Abrir

Necesita Windows y [Python 3](https://apps.microsoft.com/search?query=python%203).

- **`Poner en el escritorio.bat`**: una vez, y ya tienes el icono. Repítelo si mueves la carpeta.
- **`Iniciar.bat`**: abre sin icono.

Al cerrar la última ventana, el programa se apaga. Si algo falla al abrir, mira `datos/error.txt`.

## Tus partidas

Todo está en `datos/`, con una copia por día en `datos/copias/`. Git no la sube. En la portada, **Copias** devuelve una partida a como estaba, aunque la hayas borrado; antes guarda lo que hay.

## Los jugadores, en su móvil

En el mapa, **Jugadores → Enlace para móviles** da una dirección para quien esté en tu misma wifi. Cada uno elige su personaje y tiene el mapa descubierto, su ficha y sus dados: mueve su figura, apunta su vida y sus espacios de conjuro, y tira; todo te llega a ti al momento. Con «Solo mirar» sirve para una tele. Lo oculto y tus notas no salen de tu equipo. La primera vez, Windows pregunta si permites Python en la red: marca solo **redes privadas**. El enlace deja de valer al pulsar «Dejar de compartir» o al cerrar la app.

## Usarla en dos equipos

1. Inicia sesión en OneDrive o Google Drive en los dos, con la misma cuenta.
2. En la portada, **Sincronizar**, elige esa carpeta y pulsa «Activar». Una vez en cada equipo.

Al abrir se trae lo último, y al usarla y al cerrarla se guarda lo nuevo. Se puede jugar sin internet. Antes de salir de casa, abre la app en el portátil con conexión y mira en **Sincronizar** la hora del otro equipo. Si cambias lo mismo en los dos sin sincronizar, queda lo más reciente; lo anterior está en **Copias**.

## Apuntar ideas en la calle

[**Abre esto en tu móvil**](https://samix453.github.io/tras-la-pantalla/programa/web/bolsillo/) y añádelo a la pantalla de inicio. Escribe y listo: en el PC aparece en **Documentos**, carpeta «Ideas». Funciona sin cobertura; se envía cuando vuelve, al abrir la app.

Usa Dropbox: elígelo en **Sincronizar** en cada equipo, con la carpeta `Aplicaciones/Tras la Pantalla…`. Para tu propia copia, crea una app en [dropbox.com/developers](https://www.dropbox.com/developers/apps) y pon su «App key» en `programa/web/bolsillo/nube.js`.

## Cambiar la app

Empieza por [AGENTS.md](AGENTS.md): dice qué archivo toca cada cosa. Sirve para personas y para agentes de IA.

## Licencia

El código es [MIT](LICENSE). Hay dos cosas de otros:

- **Reglas, criaturas, conjuros y objetos** (`programa/web/data/srd.json`, `reglas.js`): esta obra incluye materiales extraídos del Documento de referencia del sistema 5.1 («SRD 5.1») de Wizards of the Coast LLC, disponible en https://dnd.wizards.com/es/resources/systems-reference-document, con licencia [Creative Commons Atribución 4.0](https://creativecommons.org/licenses/by/4.0/legalcode.es).
- **Letras** (`programa/web/fonts/`): Alegreya, Alegreya Sans, Almendra, Atkinson Hyperlegible, Fira Sans Condensed, Grenze Gotisch, IM Fell English y Pirata One, de [Google Fonts](https://fonts.google.com), con licencia [SIL Open Font 1.1](https://openfontlicense.org).
