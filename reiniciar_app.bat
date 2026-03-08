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
echo [!] Iniciando Nuevos Servidores...
echo ===================================================

echo Iniciando Backend (Servidor Node.js - Puerto 3001)...
start "Emergency Backend - Puerto 3001" cmd /k "npm run server"

echo Iniciando Frontend (App React - Puerto 3000)...
start "Emergency Frontend - Puerto 3000" cmd /k "npm start"

echo.
echo Todo listo! Puedes cerrar esta ventana.
echo ===================================================
timeout /t 5 >nul
exit
