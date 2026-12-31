"""Abre la app en su propia ventana, sin barra de navegador. El motor es el Edge (o Chrome) que ya trae el equipo."""

import os, subprocess, threading, time, traceback, webbrowser
from pathlib import Path

import server

ESPERA = 4  # segundos sin ventanas antes de apagar
MOTORES = ("Microsoft/Edge/Application/msedge.exe", "Google/Chrome/Application/chrome.exe")


def motor():
    for motor in MOTORES:
        for base in ("ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"):
            exe = Path(os.environ.get(base, "")) / motor
            if exe.is_file():
                return exe


def abrir():
    exe = motor()
    if not exe:
        return webbrowser.open(server.URL)
    subprocess.Popen(
        [
            exe,
            f"--app={server.URL}",
            f"--user-data-dir={server.DATA / 'ventana'}",  # perfil aparte: ni extensiones ni pestañas del usuario
            "--window-size=1440,900",
            "--no-first-run",
            "--no-default-browser-check",
            "--disable-background-mode",
        ]
    )


def cerrar_al_salir(srv):
    """Para el programa cuando no queda ninguna ventana abierta. Una recarga dura menos que la espera."""
    inicio, vacio = time.time(), None
    while True:
        time.sleep(1)
        if server.clients:
            inicio, vacio = None, None
        elif inicio is None:
            vacio = vacio or time.time()
            if time.time() - vacio > ESPERA:
                break
        elif time.time() - inicio > 90:  # la ventana no llegó a abrirse
            break
    srv.shutdown()


def main():
    try:
        srv = server.crear()
    except OSError:  # ya está en marcha: otra ventana sobre lo mismo
        return abrir()
    server.sincro.primera.wait(5)  # que se abra ya con lo del otro equipo
    abrir()
    threading.Thread(target=cerrar_al_salir, args=(srv,), daemon=True).start()
    srv.serve_forever()
    server.sincro.ciclo()


if __name__ == "__main__":
    try:
        main()
    except Exception:  # sin consola, el fallo se perdería
        server.DATA.mkdir(parents=True, exist_ok=True)
        (server.DATA / "error.txt").write_text(traceback.format_exc(), "utf8")
        raise
