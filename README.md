# 🚨 Sistema de Emergencias con Notificaciones

Sistema completo de gestión de emergencias con notificaciones en tiempo real, dashboard web y aplicación móvil.

## ✨ Nuevas Funcionalidades Implementadas

### 🔔 Sistema de Notificaciones
- **Sonido de Alerta**: Beep de emergencia cuando llega una nueva alerta
- **Flash Visual**: Parpadeo rojo en pantalla para llamar la atención
- **Notificaciones del Navegador**: Pop-up del sistema operativo
- **Configuración Personalizable**: Control individual de cada tipo de notificación

### 📱 Botón "Ver Detalles"
- **Modal Detallado**: Información completa de cada emergencia
- **Información del Usuario**: Nombre, teléfono, email
- **Contactos de Emergencia**: Lista de contactos notificados
- **Ubicación Precisa**: Coordenadas GPS y dirección
- **Historial Completo**: Timestamps de activación, resolución, etc.

### 👤 Datos de Usuario en Emergencias
- **Verificación por SMS**: Sistema de verificación de teléfono con código
- **Integración con App de Identidad Paraguaya**: Verificación oficial de documentos
- **Perfil Completo**: Nombre, teléfono, cédula, fecha de nacimiento
- **Estado de Verificación**: Indica si los datos han sido verificados oficialmente
- **Envío Automático**: Los datos se envían automáticamente con cada emergencia

### 🎯 Características del Dashboard
- **Contador de Nuevas Emergencias**: Botón pulsante que muestra emergencias no vistas
- **Configuración de Notificaciones**: Panel expandible para personalizar alertas
- **Estado de Permisos**: Indicador del estado de notificaciones del navegador
- **Botón de Prueba**: Para probar las notificaciones sin activar una emergencia real

## 🚀 Cómo Usar el Sistema

### 1. Configuración de Notificaciones
1. Abre el dashboard en `http://localhost:3002`
2. Expande la sección "🔔 Configuración de Notificaciones"
3. Configura las notificaciones según tus preferencias:
   - **Sonido de Alerta**: Beep de emergencia
   - **Flash Visual**: Parpadeo rojo en pantalla
   - **Notificaciones del Navegador**: Pop-up del sistema
4. Haz clic en "🧪 Probar Notificaciones" para verificar que funcionen

### 2. Recibir Alertas de Emergencia
1. Cuando llegue una nueva emergencia desde la app móvil:
   - Se reproducirá un sonido de alerta
   - Aparecerá un flash visual rojo
   - Se mostrará una notificación del navegador
   - Aparecerá un botón pulsante "🚨 Ver X Nueva(s)"

### 3. Ver Detalles de Emergencia
1. Haz clic en "Ver Detalles" en cualquier emergencia activa
2. O haz clic en el botón "🚨 Ver X Nueva(s)" para ver la primera emergencia activa
3. El modal mostrará:
   - ID y estado de la emergencia
   - Tipo de activación
   - Información del usuario
   - Contactos de emergencia
   - Ubicación GPS
   - Historial de timestamps

### 4. Probar el Sistema
```bash
# Ejecutar prueba de notificaciones
node test-notifications.js
```

### 5. Configurar Perfil en App Móvil
1. Abre la app móvil (`PanicButtonTest`)
2. Haz clic en "👤 CONFIGURAR PERFIL"
3. Sigue los pasos de configuración:
   - **Paso 1**: Ingresa tu número de teléfono
   - **Paso 2**: Verifica con código SMS (simulado)
   - **Paso 3**: Completa datos de identidad
   - **Paso 4**: Verificación con app de identidad paraguaya (simulada)
4. Los datos se enviarán automáticamente con cada emergencia

### 6. Probar con Datos de Usuario
```bash
# Simular emergencia con datos completos de usuario
node test-user-emergency.js
```

### 8. Probar Sistema de Temas Dark/Light
```bash
# Verificar que el tema dark funciona correctamente
node test-dark-theme.js
```

**Instrucciones específicas:**
1. Asegurarse de que el servidor esté ejecutándose en puerto 3001
2. Abrir el dashboard en http://localhost:3002
3. Iniciar sesión con admin/admin123
4. Probar el botón de cambio de tema (🌙/☀️) en el header
5. Verificar que ambos modales respeten el tema:
   - Modal "Ver Detalles" de emergencias
   - Modal "Configuración de Notificaciones"
6. Recargar la página y verificar que el tema se mantenga

## 🔧 Correcciones Recientes

### ✅ **Problema de Contadores al Recargar Página**

**Problema identificado:**
- Los contadores se reseteaban al recargar la página del dashboard
- El frontend calculaba las estadísticas solo desde las emergencias activas en memoria
- No usaba las estadísticas completas enviadas por el servidor

**Solución implementada:**
1. **Servidor (`server.js`):** Envía estadísticas completas en `dashboard_connected`
2. **Frontend (`LiveEmergencyDisplay.tsx`):** Usa las estadísticas del servidor en lugar de calcularlas localmente

**Cambios específicos:**
- `handleDashboardConnected`: Ahora usa `data.total`, `data.active`, `data.resolved`, `data.cancelled`
- `handleEmergencyActivated`: Usa estadísticas del servidor
- `handleEmergencyResolved`: Usa estadísticas del servidor  
- `handleEmergencyCancelled`: Usa estadísticas del servidor

**Resultado:**
- ✅ Contadores persistentes al recargar página
- ✅ Sincronización completa entre servidor y frontend
- ✅ Estadísticas precisas en tiempo real

### 🧪 **Scripts de Prueba**

```bash
# Probar sincronización de contadores
node test-frontend-sync.js

# Probar persistencia de contadores
node test-counters.js

# Probar recarga de página
node test-reload.js
```

El sistema ahora incluye persistencia completa en base de datos SQLite para todas las emergencias y datos relacionados.

### ✅ **Funcionalidades Implementadas:**

1. **Base de Datos SQLite**:
   - Archivo: `emergencies.db`
   - Tabla: `emergencies` (emergencias principales)
   - Tabla: `location_history` (historial de ubicaciones)

2. **Funciones de Persistencia**:
   - `createEmergency()`: Guardar nueva emergencia
   - `updateEmergency()`: Actualizar emergencia existente
   - `getActiveEmergencies()`: Obtener solo emergencias activas
   - `saveLocationHistory()`: Guardar historial de ubicación
   - `getStats()`: Obtener estadísticas completas

3. **Integración con WebSocket**:
   - Emergencias se guardan automáticamente en BD
   - Cache en memoria sincronizado con BD
   - Carga automática al conectar dashboard
   - **Contadores persistentes**: Total, Activas, Resueltas, Canceladas

4. **Endpoints de API**:
   - `GET /api/emergencies`: Listar emergencias activas + estadísticas
   - `GET /api/emergencies/:id`: Obtener emergencia específica
   - `GET /api/stats`: Obtener estadísticas completas

### 🎯 **Comportamiento de Contadores:**

- **Total**: Se mantiene (historial completo)
- **Activas**: Se resetea a 0 cuando se resuelven
- **Resueltas**: Se mantiene (historial de resueltas)
- **Canceladas**: Se mantiene (historial de canceladas)

### 📋 **Instrucciones de Prueba:**

1. **Iniciar servidor**: `npm run server`
2. **Verificar archivo BD**: `dir emergencies.db`
3. **Simular emergencia**: Usar app móvil o `node test-persistence-fix.js`
4. **Verificar logs**: Consola del servidor debe mostrar "✅ Emergencia guardada en BD"
5. **Reiniciar servidor**: Los datos deben persistir
6. **Probar contadores**: `node test-counters.js`

### 🔧 **Comandos Útiles:**

```bash
# Verificar archivo BD
dir emergencies.db

# Consultar BD directamente
sqlite3 emergencies.db "SELECT * FROM emergencies;"

# Ver estadísticas
sqlite3 emergencies.db "SELECT COUNT(*) FROM emergencies;"

# Probar persistencia
node test-persistence-fix.js

# Probar contadores
node test-counters.js
```

### Flujo de Datos:

1. **App Móvil** → **WebSocket** → **Servidor** → **Base de Datos**
2. **Servidor** → **WebSocket** → **Dashboard** → **Interfaz Web**
3. **Dashboard** → **WebSocket** → **Servidor** → **Base de Datos**

## 🎛️ Gestión de Alertas desde el Dashboard

### ✅ **Acciones Disponibles**

El dashboard ahora permite a los operadores gestionar las emergencias directamente desde la interfaz web:

#### **Botones de Acción Rápidos**
- **✅ Resolver**: Marcar emergencia como resuelta y cerrarla
- **❌ Cancelar**: Marcar emergencia como cancelada
- **👨‍⚕️ Atender**: Marcar como en proceso de atención

#### **Modal de Gestión Avanzada**
- **Resolver Emergencia**: Marcar como resuelta y cerrar
- **Cancelar Emergencia**: Marcar como cancelada
- **Atender Emergencia**: Marcar como en proceso de atención
- **Asignar Operador**: Asignar a un operador específico

### 🎨 **Características del Modal**

- **Tema Dark**: Modal completamente adaptado al tema oscuro
- **Scrollbar Moderno**: Scrollbar negro y moderno para mejor UX
- **Campos Dinámicos**: Campos adicionales según la acción seleccionada
- **Notas Adicionales**: Campo para agregar comentarios sobre la acción
- **Validación**: Prevención de acciones sin seleccionar

### 🔧 **Funcionalidades Técnicas**

#### **Mensajes WebSocket del Dashboard**
```javascript
// Resolver emergencia
{
  type: 'emergency_resolve',
  emergencyId: 'emergency_123',
  notes: 'Resuelta desde dashboard',
  timestamp: '2024-01-01T12:00:00.000Z'
}

// Atender emergencia
{
  type: 'emergency_attend',
  emergencyId: 'emergency_123',
  notes: 'En proceso de atención',
  operator: 'Operador Juan',
  timestamp: '2024-01-01T12:00:00.000Z'
}

// Asignar operador
{
  type: 'emergency_assign',
  emergencyId: 'emergency_123',
  notes: 'Asignación de operador',
  operator: 'Operador María',
  timestamp: '2024-01-01T12:00:00.000Z'
}
```

#### **Estados de Emergencia**
- `active`: Emergencia activa y pendiente
- `attending`: Emergencia en proceso de atención
- `resolved`: Emergencia resuelta
- `cancelled`: Emergencia cancelada

### 🧪 **Pruebas de Acciones**

```bash
# Probar acciones del dashboard
node test-dashboard-actions.js
```

**Resultado esperado:**
```
🧪 INICIANDO PRUEBA DE ACCIONES DEL DASHBOARD
==============================================
✅ Dashboard conectado
📊 Estado inicial:
   • Total emergencias: 2
   • Emergencias activas: 1
   • Emergencias resueltas: 1
   • Emergencias canceladas: 0
🎯 Usando emergencia para pruebas: emergency_123

👨‍⚕️ 2. Probando acción de atención...
✅ Acción ejecutada: emergency_attended

👤 3. Probando acción de asignación...
✅ Acción ejecutada: emergency_assigned

✅ 4. Probando acción de resolución...
✅ Acción ejecutada: emergency_resolved

🎯 PRUEBA COMPLETADA
✅ Todas las acciones del dashboard funcionan correctamente
```

1. **Activación**: Emergencia se guarda en BD + cache
2. **Actualizaciones**: Cambios se sincronizan automáticamente
3. **Reinicio**: Al reiniciar servidor, se cargan datos desde BD
4. **Dashboard**: Siempre muestra datos actualizados y persistentes

## 🌙 Sistema de Temas (Dark/Light)

El dashboard ahora incluye un sistema completo de temas que permite cambiar entre modo oscuro y claro.

### Características del Tema Dark:

- **Fondo principal**: Gris oscuro para reducir la fatiga visual
- **Header**: Adaptado con colores oscuros y bordes sutiles
- **Modales**: Todos los modales respetan el tema seleccionado
- **Botones**: Colores adaptados para mejor contraste
- **Toggles**: Estados visuales mejorados para cada tema
- **Persistencia**: El tema se guarda automáticamente en localStorage
- **Detección automática**: Respeta la preferencia del sistema operativo

### Cómo usar:

1. **Cambiar tema**: Hacer clic en el botón 🌙/☀️ en el header
2. **Verificar modales**: Los modales "Ver Detalles" y "Configuración de Notificaciones" se adaptan automáticamente
3. **Persistencia**: El tema se mantiene al recargar la página

### Elementos con tema dark:

- ✅ Fondo principal y header
- ✅ Modal de detalles de emergencia
- ✅ Modal de configuración de notificaciones
- ✅ Botones y controles
- ✅ Toggles de configuración
- ✅ Textos y colores de fondo

### Probar el tema dark:

```bash
# Ejecutar el script de prueba
node test-dark-theme.js
```

## 📋 Configuración del Sistema

### URLs del Sistema
- **Dashboard Web**: `http://localhost:3002`
- **Servidor Backend**: `http://localhost:3001`
- **WebSocket Dashboard**: `ws://localhost:3001/dashboard`
- **WebSocket Móvil**: `ws://192.168.100.22:3001/mobile`

### Configuración de la App Móvil
- **IP**: `192.168.100.22`
- **Puerto**: `3001`
- **WebSocket**: `ws://192.168.100.22:3001/mobile`

## 🔧 Comandos Útiles

### Iniciar el Sistema
```bash
# Servidor backend
npm run server

# Frontend dashboard
npm run start:3002

# Ambos simultáneamente
npm run dev
```

### Probar Notificaciones
```bash
# Simular emergencia desde línea de comandos
node test-notifications.js

# Simular emergencia con datos de usuario
node test-user-emergency.js

# Probar conectividad WebSocket
node test-connection.js
```

### Diagnóstico
```bash
# Diagnóstico completo del sistema
.\diagnostico-completo.bat
```

## 🎨 Características de UX

### Notificaciones Inteligentes
- **Sonido Doble**: Se reproduce dos veces para mayor atención
- **Flash No Intrusivo**: Parpadeo suave que no interrumpe el trabajo
- **Notificaciones Persistentes**: Requieren interacción del usuario
- **Auto-cierre**: Se cierran automáticamente después de 10 segundos

### Interfaz Responsiva
- **Diseño Adaptativo**: Funciona en desktop y móvil
- **Animaciones Suaves**: Transiciones fluidas
- **Indicadores Visuales**: Estados claros de conexión y emergencias
- **Accesibilidad**: Contraste adecuado y tamaños de texto legibles

## 🔒 Seguridad y Permisos

### Notificaciones del Navegador
- **Permisos Requeridos**: El navegador solicitará permiso la primera vez
- **Estado Visible**: Se muestra el estado de los permisos en la configuración
- **Fallback**: Si se deniegan, las otras notificaciones siguen funcionando

### Configuración Persistente
- **LocalStorage**: Las preferencias se guardan localmente
- **Persistencia**: Se mantienen entre sesiones del navegador
- **Reset**: Se pueden restaurar los valores por defecto

## 🐛 Solución de Problemas

### Las Notificaciones No Funcionan
1. Verifica que el navegador tenga permisos de notificación
2. Asegúrate de que el sonido esté habilitado en el sistema
3. Prueba con el botón "🧪 Probar Notificaciones"
4. Verifica que el servidor esté ejecutándose en puerto 3001

### El Dashboard No Se Conecta
1. Verifica que el servidor esté ejecutándose
2. Comprueba que el WebSocket esté configurado para puerto 3001
3. Revisa la consola del navegador para errores
4. Usa el botón "🔄 Reconectar"

### La App Móvil No Se Conecta
1. Verifica que esté en la misma red WiFi
2. Confirma que la IP sea `192.168.100.22`
3. Asegúrate de que el puerto sea `3001`
4. Ejecuta `configure-firewall.bat` como administrador

## 📈 Próximas Mejoras

- [ ] **Notificaciones Push**: Para dispositivos móviles
- [ ] **Sonidos Personalizables**: Diferentes tonos de alerta
- [ ] **Modo Silencioso**: Para horarios específicos
- [ ] **Historial de Notificaciones**: Log de todas las alertas
- [ ] **Integración con Sistemas Externos**: SMS, email, etc.

## 🎛️ Gestión de Alertas desde el Dashboard

### ✨ Nuevas Funcionalidades Implementadas

#### 🔘 Botones de Acción
- **Resolver Emergencia**: Marca como resuelta y cierra la alerta
- **Cancelar Emergencia**: Marca como cancelada con motivo
- **Atender Emergencia**: Marca como en proceso de atención
- **Asignar Operador**: Asigna un operador específico a la emergencia

#### 🎨 Modal de Acciones
- **Tema Dark**: Interfaz moderna con tema oscuro
- **Scrollbar Moderno**: Scrollbar negro y moderno
- **Campos Dinámicos**: Campos de operador y notas según la acción
- **Validación**: Solo permite ejecutar acciones con datos válidos

#### 🔧 Funcionalidades Técnicas
- **WebSocket Messages**: Comunicación en tiempo real con el servidor
- **Persistencia en BD**: Todas las acciones se guardan en SQLite
- **Estados de Emergencia**: `active`, `resolved`, `cancelled`, `attending`
- **Notificaciones**: Feedback visual para el usuario

### 🧪 Pruebas de Funcionalidad

#### Prueba de Acciones del Dashboard
```bash
node test-dashboard-actions.js
```

#### Crear Emergencia de Prueba
```bash
node create-test-emergency.js
```

## 📋 Historial Completo de Emergencias

### 🎯 Funcionalidades Principales

- **Tarjetas Clickeables**: Las tarjetas de estadísticas (Total, Activas, Resueltas, Canceladas) son clickeables y navegan al historial con filtros pre-aplicados
- **Filtrado Inteligente**: 
  - Click en "Total" → Muestra todas las emergencias
  - Click en "Activas" → Muestra solo emergencias activas
  - Click en "Resueltas" → Muestra solo emergencias resueltas
  - Click en "Canceladas" → Muestra solo emergencias canceladas
- **Búsqueda Avanzada**: Filtro por término de búsqueda, estado, fechas y ordenamiento
- **Navegación Intuitiva**: Botones para cambiar entre vista en tiempo real e historial
- **Interfaz Moderna**: Tabla responsive con diseño dark theme y scrollbars modernos

### 🔧 Cómo Funciona

1. **Navegación desde Tarjetas**:
   - Click en cualquier tarjeta de estadísticas
   - Se navega automáticamente al historial
   - Se aplica el filtro correspondiente al estado de la tarjeta

2. **Filtros Disponibles**:
   - **Búsqueda**: ID, tipo, usuario, teléfono
   - **Estado**: Todos, Activas, Resueltas, Canceladas, En atención
   - **Fechas**: Desde y hasta fechas específicas
   - **Ordenamiento**: Por fecha, estado o ID (ASC/DESC)

3. **API Endpoints**:
   - `GET /api/emergencies` - Obtiene todas las emergencias
   - `GET /api/stats` - Obtiene estadísticas actualizadas

### 🧪 Pruebas

```bash
# Probar funcionalidad de tarjetas clickeables
node test-clickable-cards.js

# Probar APIs de historial
node test-emergency-history.js
```

### 📊 Ejemplo de Uso

1. **Click en "Total"**: Muestra las 10 emergencias totales
2. **Click en "Activas"**: Muestra 0 emergencias activas
3. **Click en "Resueltas"**: Muestra 9 emergencias resueltas
4. **Click en "Canceladas"**: Muestra 1 emergencia cancelada
5. **Aplicar filtros adicionales**: Búsqueda, fechas, ordenamiento

### ✨ Funcionalidades del Historial

#### 🔍 Filtros Avanzados
- **Búsqueda por Texto**: ID, tipo, usuario, teléfono
- **Filtro por Estado**: Activas, resueltas, canceladas, en atención
- **Filtro por Fecha**: Rango de fechas personalizable
- **Ordenamiento**: Por fecha, estado o ID (ASC/DESC)

#### 📊 Tarjetas Clickeables
- **Total**: Click para ver todas las emergencias
- **Activas**: Click para ver solo emergencias activas
- **Resueltas**: Click para ver solo emergencias resueltas
- **Canceladas**: Click para ver solo emergencias canceladas

#### 🎨 Interfaz Moderna
- **Tema Dark**: Consistente con el resto del sistema
- **Tabla Responsiva**: Se adapta a diferentes tamaños de pantalla
- **Hover Effects**: Efectos visuales en las tarjetas y filas
- **Indicadores Visuales**: Iconos y colores por estado

#### 🔄 Navegación Intuitiva
- **Botones de Navegación**: Entre emergencias activas e historial
- **Filtro Activo**: Muestra el filtro aplicado actualmente
- **Botón de Regreso**: Volver a emergencias activas
- **Estado Vacío**: Mensajes informativos cuando no hay datos

### 🧪 Pruebas del Historial

#### Verificar APIs del Historial
```bash
node test-emergency-history.js
```

#### Probar Tarjetas Clickeables
```bash
node test-clickable-cards.js
```

### 📊 Datos Disponibles
- **Total Emergencias**: 10
- **Emergencias Activas**: 0
- **Emergencias Resueltas**: 9
- **Emergencias Canceladas**: 1

### 🔧 APIs Utilizadas
- `GET /api/emergencies`: Obtiene todas las emergencias
- `GET /api/stats`: Obtiene estadísticas actualizadas
- `GET /api/emergencies/:id`: Obtiene emergencia específica
