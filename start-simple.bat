@echo off
echo ========================================
echo 🚨 SISTEMA DE BOTON DE PANICO - SIMPLE
echo ========================================
echo.

echo 📱 Iniciando solo el servidor del dashboard...
start "Dashboard Server" cmd /k "npm run server"

echo.
echo ⏳ Esperando 3 segundos para que el servidor inicie...
timeout /t 3 /nobreak > nul

echo 📱 Iniciando App Movil (Metro)...
cd ..\panic-button-system\PanicButtonTest
start "Metro" cmd /k "npx react-native start"

echo.
echo ✅ Servicios iniciados:
echo    - Servidor: http://localhost:3001 (Backend + Dashboard)
echo    - Metro: http://localhost:8081
echo.
echo 🔧 Para conectar la app móvil:
echo    1. Asegúrate de que ambos servicios estén corriendo
echo    2. Ejecuta la app en tu dispositivo/emulador
echo    3. La app se conectará automáticamente al dashboard
echo.
echo 📋 Comandos útiles:
echo    - Ver logs del servidor: Ctrl+C en ventana "Dashboard Server"
echo    - Ver logs de Metro: Ctrl+C en ventana "Metro"
echo    - Reiniciar Metro: r (en ventana Metro)
echo    - Limpiar cache: npx react-native start --reset-cache
echo.
echo 🌐 URLs importantes:
echo    - Dashboard Web: http://localhost:3001
echo    - API REST: http://localhost:3001/api
echo    - WebSocket: ws://localhost:3001
echo.
pause
