@echo off
title Reiniciando Emergency Dashboard

echo ===================================================
echo [!] Limpiando Servidores y Ventanas Existentes...
echo ===================================================
echo Cerrando procesos y terminales anteriores...

:: Cerrar ventanas por titulo de forma mas fiable usando PowerShell
powershell -Command "Get-Process | Where-Object { $_.MainWindowTitle -like 'Emergency Backend*' -or $_.MainWindowTitle -like 'Emergency Frontend*' } | Stop-Process -Force" >nul 2>&1

:: Cerrar procesos por puerto (para asegurar que el puerto quede libre inmediatamente)
FOR /F "tokens=5" %%T IN ('netstat -a -n -o ^| findstr "LISTENING" ^| findstr ":3000 "') DO taskkill /F /PID %%T >nul 2>&1
FOR /F "tokens=5" %%T IN ('netstat -a -n -o ^| findstr "LISTENING" ^| findstr ":3001 "') DO taskkill /F /PID %%T >nul 2>&1
FOR /F "tokens=5" %%T IN ('netstat -a -n -o ^| findstr "LISTENING" ^| findstr ":3002 "') DO taskkill /F /PID %%T >nul 2>&1

echo.
echo Limpieza realizada con exito!
echo.

echo ===================================================
echo [!] Iniciando Nuevos Servidores (MODO CONSOLIDADO)...
echo ===================================================

:: Iniciar Backend y Frontend en la misma ventana usando concurrently
npm run dev

pause
exit
