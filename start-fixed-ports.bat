@echo off
echo ========================================
echo 🚨 SISTEMA DE BOTON DE PANICO - PUERTOS FIJOS
echo ========================================
echo.

echo 🌐 Verificando puertos disponibles...
netstat -an | findstr ":3000" > nul
if %errorlevel% equ 0 (
    echo ⚠️ Puerto 3000 está en uso, usando puerto 3002 para frontend
    set FRONTEND_PORT=3002
) else (
    echo ✅ Puerto 3000 disponible
    set FRONTEND_PORT=3000
)

netstat -an | findstr ":3001" > nul
if %errorlevel% equ 0 (
    echo ⚠️ Puerto 3001 está en uso, deteniendo proceso...
    for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3001"') do (
        taskkill /PID %%a /F >nul 2>&1
    )
) else (
    echo ✅ Puerto 3001 disponible
)

echo.
echo 📱 Iniciando Dashboard de Emergencias...
echo    Frontend: http://localhost:%FRONTEND_PORT%
echo    Backend:  http://localhost:3001

start "Dashboard Frontend" cmd /k "set PORT=%FRONTEND_PORT% && npm start"
timeout /t 3 /nobreak > nul
start "Dashboard Backend" cmd /k "npm run server"

echo.
echo ⏳ Esperando 5 segundos para que los servicios inicien...
timeout /t 5 /nobreak > nul

echo 📱 Iniciando App Movil (Metro)...
cd ..\panic-button-system\PanicButtonTest
start "Metro" cmd /k "npx react-native start"

echo.
echo ✅ Servicios iniciados:
echo    - Frontend: http://localhost:%FRONTEND_PORT%
echo    - Backend:  http://localhost:3001
echo    - Metro:    http://localhost:8081
echo.
echo 🔧 Para conectar la app móvil:
echo    1. Asegúrate de que todos los servicios estén corriendo
echo    2. Ejecuta la app en tu dispositivo/emulador
echo    3. La app se conectará automáticamente al dashboard
echo.
echo 📋 Comandos útiles:
echo    - Ver logs del frontend: Ctrl+C en ventana "Dashboard Frontend"
echo    - Ver logs del backend: Ctrl+C en ventana "Dashboard Backend"
echo    - Ver logs de Metro: Ctrl+C en ventana "Metro"
echo    - Reiniciar Metro: r (en ventana Metro)
echo    - Limpiar cache: npx react-native start --reset-cache
echo.
echo 🌐 URLs importantes:
echo    - Dashboard Web: http://localhost:%FRONTEND_PORT%
echo    - API REST: http://localhost:3001/api
echo    - WebSocket: ws://localhost:3001
echo.
pause
