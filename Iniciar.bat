@echo off
chcp 65001 >nul
title Tras la Pantalla
cd /d "%~dp0"
where py >nul 2>nul && (py -3 server.py & goto fin)
where python >nul 2>nul && (python server.py & goto fin)
echo Falta Python. Instala "Python 3" desde la Microsoft Store y vuelve a abrir este archivo.
:fin
if errorlevel 1 pause
