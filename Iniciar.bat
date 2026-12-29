@echo off
cd /d "%~dp0"
where pyw >nul 2>nul && (start "" pyw -3 programa\ventana.py & exit /b)
where pythonw >nul 2>nul && (start "" pythonw programa\ventana.py & exit /b)
echo Falta Python. Instala "Python 3" desde la Microsoft Store y vuelve a abrir este archivo.
pause
