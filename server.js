const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');
const path = require('path');
const EmergencyDatabase = require('./database');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Inicializar base de datos
const db = new EmergencyDatabase();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'build')));

// Almacenamiento de emergencias activas (cache en memoria)
let activeEmergencies = new Map();
let emergencyCounter = 0;

// WebSocket connections del dashboard
let dashboardConnections = new Set();

// Manejar conexiones WebSocket
wss.on('connection', (ws, req) => {
  console.log('🔌 Nueva conexión WebSocket desde:', req.socket.remoteAddress);
  console.log('📱 URL de conexión:', req.url);
  console.log('🌐 Headers:', req.headers);
  
  // Si es conexión del dashboard
  if (req.url === '/dashboard') {
    dashboardConnections.add(ws);
    console.log('✅ Dashboard conectado. Total:', dashboardConnections.size);
    
    // Cargar emergencias activas desde la base de datos
    loadActiveEmergenciesFromDB().then(async () => {
      // Obtener estadísticas completas desde BD
      const stats = await db.getStats();
      console.log('📊 Estadísticas obtenidas de BD:', stats);
      
      // Enviar estado actual
      const message = {
        type: 'dashboard_connected',
        activeEmergencies: Array.from(activeEmergencies.values()),
        total: stats.total,
        active: stats.active,
        resolved: stats.resolved,
        cancelled: stats.cancelled
      };
      console.log('📤 Enviando mensaje dashboard_connected:', message);
      ws.send(JSON.stringify(message));
    });
    
    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message);
        console.log('📨 Mensaje recibido del dashboard:', data.type);
        handleDashboardMessage(data, ws);
      } catch (error) {
        console.error('❌ Error procesando mensaje del dashboard:', error);
      }
    });
    
    ws.on('close', () => {
      dashboardConnections.delete(ws);
      console.log('🔌 Dashboard desconectado. Total:', dashboardConnections.size);
    });
  }
  
  // Si es conexión de la app móvil
  if (req.url === '/mobile') {
    console.log('📱 App móvil conectada desde:', req.socket.remoteAddress);
    
    // Enviar confirmación de conexión
    ws.send(JSON.stringify({
      type: 'mobile_connected',
      timestamp: new Date().toISOString()
    }));
    
    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message);
        console.log('📨 Mensaje recibido de app móvil:', data.type);
        handleMobileMessage(data, ws);
      } catch (error) {
        console.error('❌ Error procesando mensaje:', error);
      }
    });
    
    ws.on('close', () => {
      console.log('🔌 App móvil desconectada');
    });
    
    ws.on('error', (error) => {
      console.error('❌ Error en conexión móvil:', error);
    });
  }
});

// Manejar mensajes de la app móvil
function handleMobileMessage(data, ws) {
  console.log('Mensaje recibido de app móvil:', data.type);
  
  switch (data.type) {
    case 'emergency_activated':
      handleEmergencyActivated(data);
      break;
      
    case 'emergency_resolved':
      handleEmergencyResolved(data);
      break;
      
    case 'location_update':
      handleLocationUpdate(data);
      break;
      
    case 'emergency_cancelled':
      handleEmergencyCancelled(data);
      break;
      
    default:
      console.log('Tipo de mensaje no reconocido:', data.type);
  }
}

// Manejar solicitud de datos iniciales
async function handleRequestInitialData(ws) {
  try {
    console.log('📊 Procesando solicitud de datos iniciales...');
    
    // Cargar emergencias activas desde BD
    await loadActiveEmergenciesFromDB();
    
    // Obtener estadísticas completas
    const stats = await db.getStats();
    console.log('📊 Estadísticas para datos iniciales:', stats);
    
    // Enviar datos iniciales
    const message = {
      type: 'dashboard_connected',
      activeEmergencies: Array.from(activeEmergencies.values()),
      total: stats.total,
      active: stats.active,
      resolved: stats.resolved,
      cancelled: stats.cancelled,
      timestamp: new Date().toISOString()
    };
    
    ws.send(JSON.stringify(message));
    console.log('📤 Datos iniciales enviados al dashboard');
    
  } catch (error) {
    console.error('❌ Error enviando datos iniciales:', error);
  }
}

// Manejar mensajes del dashboard
function handleDashboardMessage(data, ws) {
  console.log('Mensaje recibido del dashboard:', data.type);
  
  switch (data.type) {
    case 'request_initial_data':
      handleRequestInitialData(ws);
      break;
      
    case 'emergency_resolve':
      handleEmergencyResolved(data);
      break;
      
    case 'emergency_cancel':
      handleEmergencyCancelled(data);
      break;
      
    case 'emergency_attend':
      handleEmergencyAttended(data);
      break;
      
    case 'emergency_assign':
      handleEmergencyAssigned(data);
      break;
      
    default:
      console.log('Tipo de mensaje del dashboard no reconocido:', data.type);
  }
}

// Manejar activación de emergencia
async function handleEmergencyActivated(data) {
  const emergencyId = data.emergencyId || `emergency_${++emergencyCounter}`;
  
  const emergency = {
    id: emergencyId,
    status: 'active',
    triggerType: data.triggerType || 'manual',
    userProfile: data.userProfile || {},
    location: data.location || {},
    contacts: data.contacts || [],
    timestamp: new Date().toISOString(),
    activatedAt: new Date().toISOString(),
    lastLocationUpdate: new Date().toISOString()
  };
  
  try {
    // Guardar en base de datos
    await db.createEmergency(emergency);
    
    // Actualizar cache en memoria
    activeEmergencies.set(emergencyId, emergency);
    
    // Obtener estadísticas actualizadas desde BD
    const stats = await db.getStats();
    
    // Notificar al dashboard
    notifyDashboard({
      type: 'emergency_activated',
      emergency: emergency,
      total: stats.total,
      active: stats.active,
      resolved: stats.resolved,
      cancelled: stats.cancelled
    });
    
    console.log('✅ Emergencia activada y guardada en BD:', emergencyId);
  } catch (error) {
    console.error('❌ Error guardando emergencia en BD:', error);
  }
}

// Manejar resolución de emergencia
async function handleEmergencyResolved(data) {
  const emergency = activeEmergencies.get(data.emergencyId);
  if (emergency) {
    emergency.status = 'resolved';
    emergency.resolvedAt = new Date().toISOString();
    emergency.resolutionNotes = data.notes || '';
    
    try {
      // Actualizar en base de datos
      await db.updateEmergency(emergency);
      
      // Eliminar del cache de emergencias activas
      activeEmergencies.delete(data.emergencyId);
      
      // Obtener estadísticas actualizadas desde BD
      const stats = await db.getStats();
      
      // Notificar al dashboard
      notifyDashboard({
        type: 'emergency_resolved',
        emergency: emergency,
        total: stats.total,
        active: stats.active,
        resolved: stats.resolved,
        cancelled: stats.cancelled
      });
      
      console.log('✅ Emergencia resuelta y eliminada del cache:', data.emergencyId);
    } catch (error) {
      console.error('❌ Error actualizando emergencia en BD:', error);
    }
  }
}

// Manejar actualización de ubicación
async function handleLocationUpdate(data) {
  const emergency = activeEmergencies.get(data.emergencyId);
  if (emergency) {
    emergency.location = data.location;
    emergency.lastLocationUpdate = new Date().toISOString();
    
    try {
      // Guardar historial de ubicación
      await db.saveLocationHistory(data.emergencyId, data.location);
      
      // Actualizar emergencia en BD
      await db.updateEmergency(emergency);
      
      // Notificar al dashboard
      notifyDashboard({
        type: 'location_update',
        emergency: emergency
      });
      
      console.log('✅ Ubicación actualizada y guardada en BD:', data.emergencyId);
    } catch (error) {
      console.error('❌ Error guardando ubicación en BD:', error);
    }
  }
}

// Manejar cancelación de emergencia
async function handleEmergencyCancelled(data) {
  const emergency = activeEmergencies.get(data.emergencyId);
  if (emergency) {
    emergency.status = 'cancelled';
    emergency.cancelledAt = new Date().toISOString();
    emergency.cancellationReason = data.notes || data.reason || '';
    
    try {
      // Actualizar en base de datos
      await db.updateEmergency(emergency);
      
      // Eliminar del cache de emergencias activas
      activeEmergencies.delete(data.emergencyId);
      
      // Obtener estadísticas actualizadas desde BD
      const stats = await db.getStats();
      
      // Notificar al dashboard
      notifyDashboard({
        type: 'emergency_cancelled',
        emergency: emergency,
        total: stats.total,
        active: stats.active,
        resolved: stats.resolved,
        cancelled: stats.cancelled
      });
      
      console.log('✅ Emergencia cancelada y eliminada del cache:', data.emergencyId);
    } catch (error) {
      console.error('❌ Error actualizando emergencia en BD:', error);
    }
  }
}

// Manejar atención de emergencia
async function handleEmergencyAttended(data) {
  const emergency = activeEmergencies.get(data.emergencyId);
  if (emergency) {
    emergency.status = 'attending';
    emergency.attendedAt = new Date().toISOString();
    emergency.attendanceNotes = data.notes || '';
    emergency.attendingOperator = data.operator || '';
    
    try {
      // Actualizar en base de datos
      await db.updateEmergency(emergency);
      
      // Notificar al dashboard
      notifyDashboard({
        type: 'emergency_attended',
        emergency: emergency
      });
      
      console.log('✅ Emergencia marcada como atendida:', data.emergencyId);
    } catch (error) {
      console.error('❌ Error actualizando emergencia en BD:', error);
    }
  }
}

// Manejar asignación de operador
async function handleEmergencyAssigned(data) {
  const emergency = activeEmergencies.get(data.emergencyId);
  if (emergency) {
    emergency.assignedOperator = data.operator || '';
    emergency.assignmentNotes = data.notes || '';
    emergency.assignedAt = new Date().toISOString();
    
    try {
      // Actualizar en base de datos
      await db.updateEmergency(emergency);
      
      // Notificar al dashboard
      notifyDashboard({
        type: 'emergency_assigned',
        emergency: emergency
      });
      
      console.log('✅ Operador asignado a emergencia:', data.emergencyId);
    } catch (error) {
      console.error('❌ Error actualizando emergencia en BD:', error);
    }
  }
}

// Cargar emergencias activas desde la base de datos
async function loadActiveEmergenciesFromDB() {
  try {
    const emergencies = await db.getActiveEmergencies();
    
    // Limpiar cache actual
    activeEmergencies.clear();
    
    // Cargar emergencias activas en cache
    emergencies.forEach(emergency => {
      activeEmergencies.set(emergency.id, emergency);
    });
    
    console.log('✅ Emergencias activas cargadas desde BD:', emergencies.length);
  } catch (error) {
    console.error('❌ Error cargando emergencias desde BD:', error);
  }
}

// Notificar a todos los dashboards conectados
function notifyDashboard(data) {
  const message = JSON.stringify(data);
  dashboardConnections.forEach(ws => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(message);
    }
  });
}

// API REST para el dashboard
app.get('/api/emergencies', async (req, res) => {
  try {
    const emergencies = await db.getAllEmergencies();
    const stats = await db.getStats();
    
    res.json({
      emergencies: emergencies,
      total: stats.total,
      active: stats.active,
      resolved: stats.resolved,
      cancelled: stats.cancelled
    });
  } catch (error) {
    console.error('❌ Error obteniendo emergencias:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/emergencies/:id', async (req, res) => {
  try {
    const emergency = await db.getEmergencyById(req.params.id);
    if (emergency) {
      res.json(emergency);
    } else {
      res.status(404).json({ error: 'Emergencia no encontrada' });
    }
  } catch (error) {
    console.error('❌ Error obteniendo emergencia:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/stats', async (req, res) => {
  try {
    const stats = await db.getStats();
    res.json(stats);
  } catch (error) {
    console.error('❌ Error obteniendo estadísticas:', error);
    res.status(500).json({ error: error.message });
  }
});

// Ruta para servir el dashboard (debe ir después de las rutas de API)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'build', 'index.html'));
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚨 Servidor de Emergencias ejecutándose en puerto ${PORT}`);
  console.log(`📱 WebSocket disponible en ws://localhost:${PORT}`);
  console.log(`🌐 Dashboard disponible en http://localhost:${PORT}`);
});
