# 🔗 Comunicación en Tiempo Real: App Móvil ↔ Dashboard

## 🎯 **Objetivo**
Conectar la app móvil `PanicButtonTest` con el dashboard web `emergency-dashboard-v2` para que las alertas lleguen instantáneamente.

## 🏗️ **Arquitectura**

```
📱 App Móvil (PanicButtonTest)
    ↓ WebSocket
🖥️ Servidor WebSocket (Node.js + Express)
    ↓ WebSocket
🌐 Dashboard Web (React + Tailwind)
```

## 🚀 **Paso 1: Instalar Dependencias del Dashboard**

```bash
cd emergency-dashboard-v2
npm install
```

## 🔧 **Paso 2: Configurar IP del Servidor**

### En `panic-button-system/PanicButtonTest/src/services/DashboardWebSocketService.js`:

```javascript
// Cambiar esta línea por tu IP local
this.serverUrl = 'ws://TU_IP_LOCAL:3001/mobile';

// Ejemplo:
this.serverUrl = 'ws://192.168.1.100:3001/mobile';
```

### Para encontrar tu IP local:
- **Windows**: `ipconfig` en CMD
- **Mac/Linux**: `ifconfig` o `ip addr` en Terminal

## 🖥️ **Paso 3: Ejecutar el Dashboard**

```bash
cd emergency-dashboard-v2

# Opción 1: Desarrollo (servidor + cliente)
npm run dev

# Opción 2: Solo servidor
npm run server

# Opción 3: Build y servir
npm run build-and-serve
```

## 📱 **Paso 4: Integrar en la App Móvil**

### En `PanicButtonTest/App.tsx`, agregar:

```javascript
import { dashboardWebSocketService } from './src/services/DashboardWebSocketService';

// En la función activatePanicMode:
const activatePanicMode = async (source = 'touch') => {
  // ... código existente ...
  
  // Enviar al dashboard
  dashboardWebSocketService.sendEmergencyActivated({
    triggerType: source,
    userProfile: userProfile,
    location: currentLocation,
    contacts: emergencyContacts
  });
  
  // ... resto del código ...
};
```

### En la función resolveEmergency:

```javascript
const resolveEmergency = async () => {
  // ... código existente ...
  
  // Notificar al dashboard
  dashboardWebSocketService.sendEmergencyResolved('Resuelta por el usuario');
  
  // ... resto del código ...
};
```

## 🌐 **Paso 5: Verificar Conexión**

### Dashboard Web:
- Abrir `http://localhost:3001`
- Ver indicador de conexión WebSocket
- Las emergencias aparecerán en tiempo real

### App Móvil:
- Activar botón de pánico
- Ver logs en consola: "✅ Conectado al dashboard"
- Ver logs: "🚨 Alerta de emergencia enviada al dashboard"

## 🔍 **Troubleshooting**

### Error: "WebSocket connection failed"
1. Verificar que el servidor esté ejecutándose
2. Verificar IP en `DashboardWebSocketService.js`
3. Verificar firewall/antivirus

### Error: "Cannot connect to server"
1. Verificar puerto 3001 no esté bloqueado
2. Verificar red WiFi (mismo router)
3. Probar con `localhost` si están en la misma máquina

### Dashboard no recibe alertas
1. Verificar logs del servidor
2. Verificar conexión WebSocket en navegador
3. Verificar que la app móvil esté enviando datos

## 📊 **Tipos de Mensajes**

### App Móvil → Dashboard:
- `emergency_activated`: Nueva emergencia
- `location_update`: Actualización de ubicación
- `emergency_resolved`: Emergencia resuelta
- `emergency_cancelled`: Emergencia cancelada

### Dashboard → App Móvil:
- `emergency_confirmed`: Confirmación de recepción
- `location_update_requested`: Solicitud de ubicación

## 🎮 **Pruebas**

### 1. **Prueba Básica:**
```bash
# Terminal 1: Dashboard
cd emergency-dashboard-v2
npm run dev

# Terminal 2: App Móvil
cd panic-button-system/PanicButtonTest
npx react-native run-android
```

### 2. **Prueba de Emergencia:**
1. Abrir dashboard en navegador
2. Activar botón de pánico en app móvil
3. Ver emergencia aparecer en tiempo real
4. Ver estadísticas actualizarse

### 3. **Prueba de Ubicación:**
1. Mover ubicación en app móvil
2. Ver actualización en dashboard
3. Ver timestamp de última actualización

## 🔒 **Seguridad**

### Para Producción:
- Usar WSS (WebSocket Secure)
- Implementar autenticación
- Validar datos de entrada
- Rate limiting
- Logs de auditoría

### Para Desarrollo:
- CORS habilitado
- Logs detallados
- Reconexión automática
- Manejo de errores

## 📱 **Configuración Avanzada**

### Personalizar Reconexión:
```javascript
// En DashboardWebSocketService.js
this.maxReconnectAttempts = 10;        // Más intentos
this.reconnectDelay = 500;             // Más rápido
```

### Personalizar Timeouts:
```javascript
// En WebSocketService.ts
private reconnectDelay = 2000;         // Más lento
private maxReconnectAttempts = 3;      // Menos intentos
```

### Logs Detallados:
```javascript
// En ambos servicios
console.log('🔍 Debug:', data);
console.log('📊 Stats:', stats);
```

## 🎉 **¡Listo!**

Ahora cuando actives el botón de pánico en la app móvil:
1. 🚨 Se enviará alerta al dashboard
2. 📍 Se actualizará ubicación en tiempo real
3. ✅ Se mostrará estado de resolución
4. 📊 Se actualizarán estadísticas automáticamente

¡Tu sistema de emergencias está completamente conectado! 🚀
