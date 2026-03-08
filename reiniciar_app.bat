@echo off
title Reiniciando Emergency Dashboard

echo ===================================================
echo [!] Limpiando Servidores Existentes...
echo ===================================================
echo Cerrando puertos 3000, 3001 y 3002...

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
