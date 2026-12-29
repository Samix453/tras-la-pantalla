@echo off
chcp 65001 >nul
cd /d "%~dp0"
where py >nul 2>nul && (py -3 programa\acceso.py & goto fin)
where python >nul 2>nul && (python programa\acceso.py & goto fin)
echo Falta Python. Instala "Python 3" desde la Microsoft Store y vuelve a abrir este archivo.
:fin
pause
