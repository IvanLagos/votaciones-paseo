@echo off
title Votacion Fin de Ano - NO CERRAR
cd /d "%~dp0"
start "" /b cmd /c "ping -n 3 127.0.0.1 >nul & start http://localhost:4040/"
node server.js
pause
