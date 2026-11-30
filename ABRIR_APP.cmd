@echo off
title Habitos - servidor local
cd /d "%~dp0"
echo.
echo Tu cuaderno: http://localhost:4173/?vista=movil
echo Deja esta ventana abierta mientras usas la app.
echo Para detener el servidor, pulsa Ctrl+C.
echo.
node server.mjs
pause
