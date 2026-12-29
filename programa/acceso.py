"""Pone el acceso directo en el escritorio. Si mueves la carpeta, vuelve a ejecutarlo."""

import os, subprocess, sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
PS = """
$s = New-Object -ComObject WScript.Shell
$l = $s.CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) 'Tras la Pantalla.lnk'))
$l.TargetPath = $env:TLP_EXE
$l.Arguments = '"' + (Join-Path $env:TLP_AQUI 'ventana.py') + '"'
$l.WorkingDirectory = Split-Path $env:TLP_AQUI
$l.IconLocation = Join-Path $env:TLP_AQUI 'web\\icono.ico'
$l.Save()
"""
exe = Path(sys.executable).with_name("pythonw.exe")
subprocess.run(
    ["powershell", "-NoProfile", "-Command", PS],
    env={**os.environ, "TLP_EXE": str(exe), "TLP_AQUI": str(AQUI)},
    check=True,
)
print("Listo: «Tras la Pantalla» está en el escritorio.")
