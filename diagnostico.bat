@echo off
echo ========================================
echo 🔍 DIAGNOSTICO DEL SISTEMA
echo ========================================
echo.

echo 📋 Verificando estructura de directorios...
if exist "package.json" (
    echo ✅ emergency-dashboard-v2/package.json encontrado
) else (
    echo ❌ package.json NO encontrado
    echo    Verifica que estés en el directorio correcto
    pause
    exit /b 1
)

if exist "..\panic-button-system\PanicButtonTest\package.json" (
    echo ✅ PanicButtonTest/package.json encontrado
) else (
    echo ❌ PanicButtonTest/package.json NO encontrado
    echo    Verifica que el directorio panic-button-system exista
    pause
    exit /b 1
)

echo.
echo 📦 Verificando dependencias del dashboard...
if exist "node_modules" (
    echo ✅ node_modules del dashboard encontrado
) else (
    echo ⚠️ node_modules del dashboard NO encontrado
    echo    Ejecutando npm install...
    npm install
)

echo.
echo 📦 Verificando dependencias de la app móvil...
cd ..\panic-button-system\PanicButtonTest
if exist "node_modules" (
    echo ✅ node_modules de la app móvil encontrado
) else (
    echo ⚠️ node_modules de la app móvil NO encontrado
    echo    Ejecutando npm install...
    npm install
)

echo.
echo 🔧 Verificando configuración del servidor...
if exist "src\config\ServerConfig.js" (
    echo ✅ ServerConfig.js encontrado
) else (
    echo ❌ ServerConfig.js NO encontrado
    echo    Verifica la configuración del servidor
)

echo.
echo 🌐 Verificando puertos disponibles...
netstat -an | findstr ":3001" > nul
if %errorlevel% equ 0 (
    echo ⚠️ Puerto 3001 está en uso
    echo    Deteniendo proceso en puerto 3001...
    for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3001"') do (
        taskkill /PID %%a /F >nul 2>&1
    )
) else (
    echo ✅ Puerto 3001 disponible
)

netstat -an | findstr ":8081" > nul
if %errorlevel% equ 0 (
    echo ⚠️ Puerto 8081 está en uso
    echo    Deteniendo proceso en puerto 8081...
    for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":8081"') do (
        taskkill /PID %%a /F >nul 2>&1
    )
) else (
    echo ✅ Puerto 8081 disponible
)

echo.
echo 🚀 Iniciando servicios...
echo.
echo 📱 Iniciando servidor del dashboard...
cd ..\..\emergency-dashboard-v2
start "Dashboard Server" cmd /k "npm run server"

echo.
echo ⏳ Esperando 3 segundos...
timeout /t 3 /nobreak > nul

echo 📱 Iniciando Metro...
cd ..\panic-button-system\PanicButtonTest
start "Metro" cmd /k "npx react-native start"

echo.
echo ✅ Diagnóstico completado
echo.
echo 🌐 URLs del sistema:
echo    - Dashboard: http://localhost:3001
echo    - Metro: http://localhost:8081
echo.
echo 📋 Próximos pasos:
echo    1. Abre http://localhost:3001 en tu navegador
echo    2. Ejecuta la app móvil en tu dispositivo/emulador
echo    3. Activa el botón de pánico para probar la comunicación
echo.
pause
