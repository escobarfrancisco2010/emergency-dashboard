@echo off
echo ========================================
echo 🛑 DETENIENDO SISTEMA DE BOTON DE PANICO
echo ========================================
echo.

echo 🔍 Buscando procesos del sistema...

echo 📱 Deteniendo procesos de React (puertos 3000, 3002)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000"') do (
    echo    Deteniendo proceso en puerto 3000 (PID: %%a)
    taskkill /PID %%a /F >nul 2>&1
)
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3002"') do (
    echo    Deteniendo proceso en puerto 3002 (PID: %%a)
    taskkill /PID %%a /F >nul 2>&1
)

echo 📱 Deteniendo procesos del servidor (puerto 3001)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3001"') do (
    echo    Deteniendo proceso en puerto 3001 (PID: %%a)
    taskkill /PID %%a /F >nul 2>&1
)

echo 📱 Deteniendo procesos de Metro (puerto 8081)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":8081"') do (
    echo    Deteniendo proceso en puerto 8081 (PID: %%a)
    taskkill /PID %%a /F >nul 2>&1
)

echo.
echo 🔍 Verificando que los puertos estén libres...
netstat -an | findstr ":3000" > nul
if %errorlevel% equ 0 (
    echo ⚠️ Puerto 3000 aún en uso
) else (
    echo ✅ Puerto 3000 libre
)

netstat -an | findstr ":3001" > nul
if %errorlevel% equ 0 (
    echo ⚠️ Puerto 3001 aún en uso
) else (
    echo ✅ Puerto 3001 libre
)

netstat -an | findstr ":3002" > nul
if %errorlevel% equ 0 (
    echo ⚠️ Puerto 3002 aún en uso
) else (
    echo ✅ Puerto 3002 libre
)

netstat -an | findstr ":8081" > nul
if %errorlevel% equ 0 (
    echo ⚠️ Puerto 8081 aún en uso
) else (
    echo ✅ Puerto 8081 libre
)

echo.
echo ✅ Sistema detenido
echo.
echo 📋 Para reiniciar:
echo    - start-servers.bat (completo)
echo    - start-simple.bat (solo servidor)
echo    - start-fixed-ports.bat (con detección de puertos)
echo.
pause
