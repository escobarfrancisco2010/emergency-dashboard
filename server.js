const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const EmergencyDatabase = require('./database');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3001;

// Configurar Socket.io con CORS permitir todo para desarrollo
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  },
  pingTimeout: 60000,
});

// Namespaces para separar dashboard de apps móviles
const dashboardNamespace = io.of('/dashboard');
const mobileNamespace = io.of('/mobile');

// Inicializar base de datos
const db = new EmergencyDatabase();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'build')));

// Almacenamiento de emergencias activas (cache en memoria)
let activeEmergencies = new Map();
let emergencyCounter = 0;

// Almacenamiento de conexiones (opcional con socket.io, pero útil para contadores)
let dashboardConnections = new Set();
let mobileConnections = new Set();

// Manejar conexiones Dashboard
dashboardNamespace.on('connection', (socket) => {
  console.log('🔌 Nuevo Dashboard conectado:', socket.id);
  dashboardConnections.add(socket);

  // Cargar TODAS las emergencias desde la base de datos
  db.getAllEmergencies().then(async (allEmergencies) => {
    await loadActiveEmergenciesFromDB();
    const stats = await db.getStats();

    const message = {
      type: 'dashboard_connected',
      activeEmergencies: allEmergencies,
      total: stats.total,
      active: stats.active,
      attending: stats.attending,
      resolved: stats.resolved,
      cancelled: stats.cancelled
    };

    socket.emit('message', message);
  });

  socket.on('message', (data) => {
    try {
      console.log('📨 Mensaje recibido del dashboard:', data.type);
      handleDashboardMessage(data, socket);
    } catch (error) {
      console.error('❌ Error procesando mensaje del dashboard:', error);
    }
  });

  socket.on('disconnect', () => {
    dashboardConnections.delete(socket);
    console.log('🔌 Dashboard desconectado. Total:', dashboardConnections.size);
  });
});

// Manejar conexiones Mobile
mobileNamespace.on('connection', (socket) => {
  console.log('📱 App móvil conectada:', socket.id);
  mobileConnections.add(socket);

  // Enviar confirmación de conexión
  socket.emit('message', {
    type: 'mobile_connected',
    timestamp: new Date().toISOString()
  });

  socket.on('message', (data) => {
    try {
      console.log('📨 Mensaje recibido de app móvil:', data.type);
      handleMobileMessage(data, socket);
    } catch (error) {
      console.error('❌ Error procesando mensaje:', error);
    }
  });

  socket.on('disconnect', () => {
    mobileConnections.delete(socket);
    console.log('🔌 App móvil desconectada. Total:', mobileConnections.size);
  });

  socket.on('error', (error) => {
    console.error('❌ Error en conexión móvil:', error);
  });
});

// Manejar mensajes de la app móvil
function handleMobileMessage(data, socket) {
  console.log('📱 Mensaje recibido de app móvil:', {
    type: data.type,
    emergencyId: data.emergencyId,
    timestamp: new Date().toISOString()
  });

  switch (data.type) {
    case 'emergency_activated':
      console.log('🚨 EMERGENCIA ACTIVADA RECIBIDA:', {
        emergencyId: data.emergencyId,
        trackingId: data.trackingId,
        sessionId: data.sessionId,
        triggerType: data.triggerType,
        location: data.location ? 'SI' : 'NO',
        contacts: data.contacts ? data.contacts.length : 0,
        bilateralTracking: !!data.trackingId
      });
      handleEmergencyActivated(data, socket);
      break;

    case 'emergency_resolved':
      console.log('✅ EMERGENCIA RESUELTA RECIBIDA:', {
        emergencyId: data.emergencyId,
        notes: data.notes
      });
      handleEmergencyResolved(data);
      break;

    case 'location_update':
      console.log('📍 ACTUALIZACIÓN DE UBICACIÓN RECIBIDA:', {
        emergencyId: data.emergencyId,
        location: data.location ? `${data.location.latitude},${data.location.longitude}` : 'NO'
      });
      handleLocationUpdate(data);
      break;

    case 'emergency_cancelled':
      console.log('❌ EMERGENCIA CANCELADA RECIBIDA:', {
        emergencyId: data.emergencyId,
        reason: data.reason
      });
      handleEmergencyCancelled(data);
      break;

    default:
      console.log('❓ Tipo de mensaje no reconocido:', data.type);
  }
}

// Manejar solicitud de datos iniciales
async function handleRequestInitialData(socket) {
  try {
    console.log('📊 Procesando solicitud de datos iniciales...');

    // Cargar emergencias activas en memoria para no romper backend
    await loadActiveEmergenciesFromDB();

    // Obtener TODAS para render del front
    const allEmergencies = await db.getAllEmergencies();

    // Obtener estadísticas completas
    const stats = await db.getStats();

    // Obtener historial de notificaciones persistidas
    const notifications = await db.getNotifications(50);
    console.log('📊 Estadísticas y notificaciones para datos iniciales:', {
      stats,
      notificationsCount: notifications.length
    });

    // Enviar datos iniciales
    const message = {
      type: 'dashboard_connected',
      activeEmergencies: allEmergencies, // Reuse prop for backward compat
      notifications: notifications,
      total: stats.total,
      active: stats.active,
      attending: stats.attending,
      resolved: stats.resolved,
      cancelled: stats.cancelled,
      timestamp: new Date().toISOString()
    };

    socket.emit('message', message);
    console.log('📤 Datos iniciales enviados al dashboard con historial de notificaciones');

  } catch (error) {
    console.error('❌ Error enviando datos iniciales:', error);
  }
}

// Manejar mensajes del dashboard
function handleDashboardMessage(data, socket) {
  console.log('📬 [WebSocket] Mensaje recibido del dashboard:', JSON.stringify(data));
  console.log('➡️ Procesando tipo:', data.type);

  switch (data.type) {
    case 'request_initial_data':
      handleRequestInitialData(socket);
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

    case 'simulate_emergency':
      console.log('🧪 Solicitud de simulación de emergencia desde dashboard');
      handleEmergencyActivated(data, ws).catch(err => console.error('Error en simulación:', err));
      break;

    case 'emergency_comment':
      handleEmergencyComment(data).catch(err => console.error('Error en comentario:', err));
      break;

    default:
      console.log('Tipo de mensaje del dashboard no reconocido:', data.type);
  }
}

// Manejar activación de emergencia
async function handleEmergencyActivated(data, socket) {
  const emergencyId = data.emergencyId || `emergency_${++emergencyCounter}`;

  // Sistema de tracking bilateral
  const trackingId = data.trackingId;
  const sessionId = data.sessionId;
  const originalTimestamp = data.originalTimestamp;

  console.log('🔧 Creando emergencia con datos:', {
    emergencyId,
    trackingId,
    sessionId,
    triggerType: data.triggerType,
    hasLocation: !!data.location,
    contactsCount: data.contacts ? data.contacts.length : 0,
    hasUserProfile: !!data.userProfile,
    bilateralTracking: !!trackingId
  });

  const emergency = {
    id: emergencyId,
    status: 'active',
    triggerType: data.triggerType || 'manual',
    userProfile: data.userProfile || {},
    medicalProfile: data.medicalProfile || {},
    location: data.location || {},
    contacts: data.contacts || [],
    timestamp: new Date().toISOString(),
    activatedAt: new Date().toISOString(),
    lastLocationUpdate: new Date().toISOString(),
    // Información de tracking bilateral
    trackingId: trackingId,
    sessionId: sessionId,
    originalTimestamp: originalTimestamp
  };

  try {
    console.log('💾 Guardando emergencia en base de datos...');
    // Guardar en base de datos
    await db.createEmergency(emergency);
    console.log('✅ Emergencia guardada en BD exitosamente');

    // Actualizar cache en memoria
    activeEmergencies.set(emergencyId, emergency);
    console.log('📝 Cache actualizado:', activeEmergencies.size, 'emergencias activas');

    // Obtener estadísticas actualizadas desde BD
    const stats = await db.getStats();
    console.log('📊 Estadísticas obtenidas:', stats);

    const notification = {
      type: 'emergency',
      title: `#${emergency.id.split('_')[1] || emergency.id.substring(0, 6)}`,
      message: `ESTADO: ACTIVO | ACCIÓN: ACTIVACIÓN | TIPO: ${emergency.triggerType.toUpperCase()} | NOMBRE: ${emergency.userProfile?.fullName || 'Usuario'}`,
      emergency: emergency,
      timestamp: emergency.activatedAt
    };

    await saveAndNotify(notification, {
      type: 'emergency_activated',
      emergency: emergency
    });

    // Enviar respuesta específica al móvil si hay tracking bilateral
    if (trackingId && socket) {
      console.log('📱 Enviando respuesta específica al móvil...');
      const mobileResponse = {
        type: 'dashboard_response',
        responseType: 'dashboard_ack',
        trackingId: trackingId,
        emergencyId: emergencyId,
        sessionId: sessionId,
        message: 'Emergencia recibida y procesada por el dashboard',
        timestamp: new Date().toISOString(),
        operator: 'Sistema Dashboard',
        emergency: {
          id: emergencyId,
          status: 'active',
          triggerType: data.triggerType,
          activatedAt: emergency.activatedAt
        }
      };

      try {
        socket.emit('message', mobileResponse);
        console.log('✅ Respuesta específica enviada al móvil:', trackingId);
      } catch (error) {
        console.error('❌ Error enviando respuesta específica al móvil:', error);
      }
    }

    console.log('🎉 ¡EMERGENCIA COMPLETA PROCESADA!', {
      emergencyId,
      trackingId,
      totalEmergencies: activeEmergencies.size,
      dashboardConnections: dashboardConnections.size,
      bilateralTracking: !!trackingId
    });

  } catch (error) {
    console.error('❌ Error procesando emergencia:', error);
    console.error('Stack trace:', error.stack);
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

      // Obtener datos de analíticas actualizados
      const [trends, responseTimes, locations, triggerTypes, generalStats] = await Promise.all([
        db.getEmergencyTrends(30),
        db.getResponseTimes(7),
        db.getLocationStats(30),
        db.getTriggerTypeStats(30),
        db.getGeneralStats(30)
      ]);

      const notification = {
        type: 'resolved',
        title: `#${emergency.id.split('_')[1] || emergency.id.substring(0, 6)}`,
        message: `ESTADO: FINALIZADO | ACCIÓN: RESOLVER | OP: ${emergency.attendingOperator || 'Sistema'}`,
        emergency: emergency,
        timestamp: emergency.resolvedAt
      };

      await saveAndNotify(notification, {
        type: 'emergency_resolved',
        emergency: emergency,
        analyticsUpdate: {
          timeRangeData: trends,
          responseTimeData: responseTimes,
          locationData: locations,
          triggerTypeData: triggerTypes,
          totalStats: generalStats
        }
      });

      // Notificar a las apps móviles

      // Notificar a las apps móviles
      notifyMobile({
        type: 'emergency_status_update',
        emergency: emergency,
        status: 'resolved',
        timestamp: new Date().toISOString()
      });

      // Enviar respuesta específica al móvil si hay tracking bilateral
      if (emergency.trackingId && emergency.sessionId) {
        console.log('📱 Enviando respuesta específica de resolución al móvil:', emergency.trackingId);
        sendSpecificMobileResponse(
          emergency.trackingId,
          emergency.sessionId,
          data.emergencyId,
          'emergency_resolved',
          {
            message: 'Su emergencia ha sido resuelta exitosamente',
            operator: emergency.attendingOperator || 'Sistema Dashboard',
            status: 'resolved',
            resolvedAt: emergency.resolvedAt,
            notes: emergency.resolutionNotes
          }
        );
      }

      console.log('✅ Emergencia resuelta y eliminada del cache:', {
        emergencyId: data.emergencyId,
        trackingId: emergency.trackingId,
        operator: emergency.attendingOperator
      });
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

      // Obtener datos de analíticas actualizados
      const [trends, locations, triggerTypes, generalStats] = await Promise.all([
        db.getEmergencyTrends(30),
        db.getLocationStats(30),
        db.getTriggerTypeStats(30),
        db.getGeneralStats(30)
      ]);

      const notification = {
        type: 'cancelled',
        title: `#${emergency.id.split('_')[1] || emergency.id.substring(0, 6)}`,
        message: `ESTADO: ANULADO | ACCIÓN: CANCELAR | MOTIVO: ${emergency.cancellationReason || 'Sin motivo'}`,
        emergency: emergency,
        timestamp: emergency.cancelledAt
      };

      await saveAndNotify(notification, {
        type: 'emergency_cancelled',
        emergency: emergency,
        analyticsUpdate: {
          timeRangeData: trends,
          locationData: locations,
          triggerTypeData: triggerTypes,
          totalStats: generalStats
        }
      });

      // Notificar a las apps móviles

      // Notificar a las apps móviles
      notifyMobile({
        type: 'emergency_status_update',
        emergency: emergency,
        status: 'cancelled',
        timestamp: new Date().toISOString()
      });

      // Enviar respuesta específica al móvil si hay tracking bilateral
      if (emergency.trackingId && emergency.sessionId) {
        console.log('📱 Enviando respuesta específica de cancelación al móvil:', emergency.trackingId);
        sendSpecificMobileResponse(
          emergency.trackingId,
          emergency.sessionId,
          data.emergencyId,
          'emergency_cancelled',
          {
            message: `Su emergencia ha sido cancelada: ${emergency.cancellationReason || 'Sin motivo especificado'}`,
            operator: emergency.attendingOperator || 'Sistema Dashboard',
            status: 'cancelled',
            cancelledAt: emergency.cancelledAt,
            reason: emergency.cancellationReason
          }
        );
      }

      console.log('✅ Emergencia cancelada y eliminada del cache:', {
        emergencyId: data.emergencyId,
        trackingId: emergency.trackingId,
        reason: emergency.cancellationReason
      });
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
    emergency.attendingAt = new Date().toISOString();
    emergency.attendanceNotes = data.notes || '';
    emergency.assignedOperator = data.operator || '';

    try {
      // Actualizar en base de datos
      await db.updateEmergency(emergency);

      // Obtener estadísticas actualizadas desde BD
      const stats = await db.getStats();

      // Obtener datos de analíticas actualizados para actualización en tiempo real
      const [trends, generalStats] = await Promise.all([
        db.getEmergencyTrends(30),
        db.getGeneralStats(30)
      ]);

      const notification = {
        type: 'attending',
        title: `#${emergency.id.split('_')[1] || emergency.id.substring(0, 6)}`,
        message: `ESTADO: EN GESTIÓN | ACCIÓN: ATENDER | OP: ${emergency.assignedOperator}`,
        emergency: emergency,
        timestamp: emergency.attendingAt
      };

      await saveAndNotify(notification, {
        type: 'emergency_attended',
        emergency: emergency,
        analyticsUpdate: {
          timeRangeData: trends,
          totalStats: generalStats
        }
      });

      // Notificar a las apps móviles

      // Notificar a las apps móviles
      notifyMobile({
        type: 'emergency_status_update',
        emergency: emergency,
        status: 'attending',
        timestamp: new Date().toISOString()
      });

      // Enviar respuesta específica al móvil si hay tracking bilateral
      if (emergency.trackingId && emergency.sessionId) {
        console.log('📱 Enviando respuesta específica de atención al móvil:', emergency.trackingId);
        sendSpecificMobileResponse(
          emergency.trackingId,
          emergency.sessionId,
          data.emergencyId,
          'operator_assigned',
          {
            message: `Operador ${emergency.assignedOperator || 'desconocido'} está atendiendo su emergencia`,
            operator: emergency.assignedOperator || 'Sistema Dashboard',
            status: 'attending',
            attendingAt: emergency.attendingAt,
            notes: emergency.attendanceNotes
          }
        );
      }

      console.log('✅ Emergencia marcada como atendida:', {
        emergencyId: data.emergencyId,
        trackingId: emergency.trackingId,
        operator: emergency.attendingOperator
      });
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

      // Notificar a las apps móviles
      notifyMobile({
        type: 'emergency_status_update',
        emergency: emergency,
        status: 'assigned',
        timestamp: new Date().toISOString()
      });

      console.log('✅ Operador asignado a emergencia:', data.emergencyId);
    } catch (error) {
      console.error('❌ Error actualizando emergencia en BD:', error);
    }
  }
}

// Manejar comentario de operador
async function handleEmergencyComment(data) {
  console.log('💬 [Server] Intentando procesar comentario:', data);
  const { emergencyId, text, notes, operator } = data;
  const commentText = text || notes; // Aceptar ambos campos

  if (!commentText) {
    console.error('❌ [Server] Error: El comentario no tiene texto');
    return;
  }

  const emergency = activeEmergencies.get(emergencyId);
  console.log('🔍 [Server] Emergencia en cache encontrada:', !!emergency);

  if (emergency) {
    if (!emergency.comments) {
      emergency.comments = [];
    }

    const newComment = {
      text: commentText,
      operator: operator || 'Operador Central',
      timestamp: new Date().toISOString()
    };

    emergency.comments.push(newComment);

    try {
      await db.updateEmergency(emergency);

      // Notificar a todos los dashboards conectados de la actualización técnica
      notifyDashboard({
        type: 'comment_added',
        emergencyId: emergencyId,
        comment: newComment,
        emergency: emergency // Enviar emergencia completa con historial
      });

      console.log(`✅ Comentario guardado para ${emergencyId}: "${commentText}"`);
    } catch (error) {
      console.error('❌ Error guardando comentario en BD:', error);
    }
  } else {
    // Si no está en cache, intentar cargar de BD
    try {
      const dbEmergency = await db.getEmergencyById(emergencyId);
      if (dbEmergency) {
        if (!dbEmergency.comments) dbEmergency.comments = [];
        const newComment = {
          text: commentText,
          operator: operator || 'Operador Central',
          timestamp: new Date().toISOString()
        };
        dbEmergency.comments.push(newComment);
        await db.updateEmergency(dbEmergency);

        notifyDashboard({
          type: 'comment_added',
          emergencyId: emergencyId,
          comment: newComment,
          emergency: dbEmergency
        });
      }
    } catch (err) {
      console.error('❌ Error al procesar comentario para emergencia historial:', err);
    }
  }
}

// Cargar emergencias activas desde la base de datos
async function loadActiveEmergenciesFromDB() {
  try {
    const emergencies = await db.getActiveEmergencies();

    console.log('📊 Emergencias activas en BD:', emergencies.length);
    console.log('📊 Emergencias en cache actual:', activeEmergencies.size);

    // En lugar de limpiar completamente el cache, solo agregar las que no estén
    // Esto preserva los cambios en memoria que aún no se han guardado en BD
    let addedCount = 0;
    emergencies.forEach(emergency => {
      if (!activeEmergencies.has(emergency.id)) {
        activeEmergencies.set(emergency.id, emergency);
        addedCount++;
      }
    });

    console.log('✅ Emergencias agregadas al cache:', addedCount);
    console.log('📊 Total emergencias en cache después de carga:', activeEmergencies.size);
  } catch (error) {
    console.error('❌ Error cargando emergencias desde BD:', error);
  }
}

// Notificar a todos los dashboards conectados
// Notificar a todos los dashboards conectados
async function saveAndNotify(notification, extraData = {}) {
  try {
    // 1. Persistir en BD
    await db.createNotification(notification);

    // 2. Obtener estadísticas frescas para que el front se actualice siempre
    const stats = await db.getStats();

    // 3. Notificar al dashboard con el evento específico o por defecto 'new_notification'
    notifyDashboard({
      type: extraData.type || 'new_notification',
      notification: notification,
      total: stats.total,
      active: stats.active,
      attending: stats.attending,
      resolved: stats.resolved,
      cancelled: stats.cancelled,
      ...extraData
    });

    console.log(`📢 Notificación "${notification.title}" enviada y persistida.`);
  } catch (error) {
    console.error('❌ Error en saveAndNotify:', error);
  }
}

function notifyDashboard(data) {
  dashboardNamespace.emit('message', data);
  console.log(`✅ Mensaje enviado a todas las conexiones del dashboard via namespace`);
}

// === SISTEMA DE TRACKING BILATERAL ===

// Enviar respuesta específica a una app móvil por tracking ID
function sendSpecificMobileResponse(trackingId, sessionId, emergencyId, responseType, data) {
  console.log('📱 Buscando conexión móvil para respuesta específica:', {
    trackingId,
    sessionId,
    emergencyId,
    responseType
  });

  // Buscar la emergencia correspondiente para obtener información de tracking
  const emergency = activeEmergencies.get(emergencyId);
  if (!emergency || !emergency.trackingId || !emergency.sessionId) {
    console.log('⚠️ Emergencia no encontrada o sin información de tracking bilateral');
    return false;
  }

  // Verificar que el tracking coincida
  if (emergency.trackingId !== trackingId || emergency.sessionId !== sessionId) {
    console.log('⚠️ Tracking ID o Session ID no coinciden');
    return false;
  }

  // Enviar respuesta específica al móvil
  const mobileResponse = {
    type: 'dashboard_response',
    responseType: responseType,
    trackingId: trackingId,
    emergencyId: emergencyId,
    sessionId: sessionId,
    message: data.message || `Respuesta del dashboard: ${responseType}`,
    timestamp: new Date().toISOString(),
    operator: data.operator || 'Sistema Dashboard',
    emergency: {
      id: emergencyId,
      status: emergency.status,
      triggerType: emergency.triggerType,
      activatedAt: emergency.activatedAt,
      attendingAt: emergency.attendingAt,
      resolvedAt: emergency.resolvedAt,
      cancelledAt: emergency.cancelledAt,
      assignedOperator: emergency.assignedOperator
    },
    ...data
  };

  // En Socket.io podemos usar rooms para esto de manera más eficiente, 
  // pero para mantener compatibilidad buscamos en el Set de conexiones
  let sentToMobile = false;

  mobileConnections.forEach(socket => {
    if (socket.connected) {
      try {
        socket.emit('message', mobileResponse);
        console.log('✅ Respuesta específica enviada al móvil:', {
          trackingId,
          responseType,
          emergencyId
        });
        sentToMobile = true;
      } catch (error) {
        console.error('❌ Error enviando respuesta específica al móvil:', error);
      }
    }
  });

  if (!sentToMobile) {
    console.log('⚠️ No se pudo enviar respuesta específica - conexión móvil no encontrada');
  }

  return sentToMobile;
}

function notifyMobile(data) {
  mobileNamespace.emit('message', data);
  console.log(`✅ Mensaje enviado a todas las conexiones móviles via namespace`);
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
      attending: stats.attending,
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

// =============================================
// ENDPOINTS DE ANALÍTICAS
// =============================================

// Obtener tendencias de emergencias por período
app.get('/api/analytics/trends', async (req, res) => {
  try {
    const { range = '30d' } = req.query;
    let days = 30;
    if (range === '7d') days = 7;
    else if (range === '30d') days = 30;
    else if (range === '90d') days = 90;
    else if (range === '6m') days = 180;
    else if (range === '1y') days = 365;
    else if (range.endsWith('d')) days = parseInt(range) || 30;

    console.log(`📊 Obteniendo tendencias para ${days} días`);

    const trends = await db.getEmergencyTrends(days);
    res.json({
      success: true,
      data: trends,
      range: range,
      days: days
    });
  } catch (error) {
    console.error('❌ Error obteniendo tendencias:', error);
    res.status(500).json({
      success: false,
      error: 'Error interno del servidor',
      details: error.message
    });
  }
});

// Obtener tiempos de respuesta promedio
app.get('/api/analytics/response-times', async (req, res) => {
  try {
    const { range = '7d' } = req.query;
    let days = 7;
    if (range === '7d') days = 7;
    else if (range === '30d') days = 30;
    else if (range === '90d') days = 90;
    else if (range === '6m') days = 180;
    else if (range === '1y') days = 365;
    else if (range.endsWith('d')) days = parseInt(range) || 7;

    console.log(`⏱️ Obteniendo tiempos de respuesta para ${days} días`);

    const responseTimes = await db.getResponseTimes(days);
    res.json({
      success: true,
      data: responseTimes,
      range: range
    });
  } catch (error) {
    console.error('❌ Error obteniendo tiempos de respuesta:', error);
    res.status(500).json({
      success: false,
      error: 'Error interno del servidor',
      details: error.message
    });
  }
});

// Obtener historial de notificaciones persistidas
app.get('/api/notifications', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const notifications = await db.getNotifications(limit);
    res.json(notifications || []);
  } catch (error) {
    console.error('❌ Error obteniendo notificaciones:', error);
    res.status(500).json({ error: error.message });
  }
});

// Obtener estadísticas de ubicaciones
app.get('/api/analytics/locations', async (req, res) => {
  try {
    const { range = '30d' } = req.query;
    let days = 30;
    if (range === '7d') days = 7;
    else if (range === '30d') days = 30;
    else if (range === '90d') days = 90;
    else if (range === '6m') days = 180;
    else if (range === '1y') days = 365;
    else if (range.endsWith('d')) days = parseInt(range) || 30;

    console.log(`📍 Obteniendo estadísticas de ubicaciones para ${days} días`);

    const locations = await db.getLocationStats(days);
    res.json({
      success: true,
      data: locations,
      range: range
    });
  } catch (error) {
    console.error('❌ Error obteniendo estadísticas de ubicaciones:', error);
    res.status(500).json({
      success: false,
      error: 'Error interno del servidor',
      details: error.message
    });
  }
});

// Obtener estadísticas de tipos de emergencia
app.get('/api/analytics/trigger-types', async (req, res) => {
  try {
    const { range = '30d' } = req.query;
    let days = 30;
    if (range === '7d') days = 7;
    else if (range === '30d') days = 30;
    else if (range === '90d') days = 90;
    else if (range === '6m') days = 180;
    else if (range === '1y') days = 365;
    else if (range.endsWith('d')) days = parseInt(range) || 30;

    console.log(`🏷️ Obteniendo tipos de emergencia para ${days} días`);

    const triggerTypes = await db.getTriggerTypeStats(days);
    res.json({
      success: true,
      data: triggerTypes,
      range: range
    });
  } catch (error) {
    console.error('❌ Error obteniendo tipos de emergencia:', error);
    res.status(500).json({
      success: false,
      error: 'Error interno del servidor',
      details: error.message
    });
  }
});

// Obtener estadísticas generales
app.get('/api/analytics/stats', async (req, res) => {
  try {
    const { range = '30d' } = req.query;
    let days = 30;
    if (range === '7d') days = 7;
    else if (range === '30d') days = 30;
    else if (range === '90d') days = 90;
    else if (range === '6m') days = 180;
    else if (range === '1y') days = 365;
    else if (range.endsWith('d')) days = parseInt(range) || 30;

    console.log(`📊 Obteniendo estadísticas generales para ${days} días`);

    const stats = await db.getGeneralStats(days);
    res.json({
      success: true,
      data: stats,
      range: range
    });
  } catch (error) {
    console.error('❌ Error obteniendo estadísticas generales:', error);
    res.status(500).json({
      success: false,
      error: 'Error interno del servidor',
      details: error.message
    });
  }
});

// Endpoint consolidado para todas las analíticas
app.get('/api/analytics/dashboard', async (req, res) => {
  try {
    const { range = '30d' } = req.query;
    let days = 30;
    if (range === '7d') days = 7;
    else if (range === '30d') days = 30;
    else if (range === '90d') days = 90;
    else if (range === '6m') days = 180;
    else if (range === '1y') days = 365;
    else if (range.endsWith('d')) days = parseInt(range) || 30;

    console.log(`📈 Obteniendo dashboard completo de analíticas para ${days} días`);

    const [trends, responseTimes, locations, triggerTypes, stats] = await Promise.all([
      db.getEmergencyTrends(days),
      db.getResponseTimes(Math.min(days, 7)), // Máximo 7 días para tiempos de respuesta
      db.getLocationStats(days),
      db.getTriggerTypeStats(days),
      db.getGeneralStats(days)
    ]);

    res.json({
      success: true,
      data: {
        timeRangeData: trends,
        responseTimeData: responseTimes,
        locationData: locations,
        triggerTypeData: triggerTypes,
        totalStats: stats
      },
      range: range,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('❌ Error obteniendo dashboard de analíticas:', error);
    res.status(500).json({
      success: false,
      error: 'Error interno del servidor',
      details: error.message
    });
  }
});

// Ruta para servir el dashboard (debe ir después de las rutas de API)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'build', 'index.html'));
});

// Puerto ya definido al inicio del archivo
// =============================================
// MONITOR DE EMERGENCIAS SINCRO-PULSADO (Evita Saturación)
// =============================================
// Secuencia de pausas en minutos: 5', 10', 3', 7'
const PULSE_OFF_INTERVALS = [5, 10, 3, 7];
let currentPulseIndex = 0;
let reminderBacklogOffset = 0;

async function runReminderCycle() {
  try {
    const unattended = await db.getActiveEmergencies();
    if (unattended.length === 0) {
      // Si no hay nada, reintentar en 1 minuto
      setTimeout(runReminderCycle, 60000);
      return;
    }

    const numOperators = dashboardConnections.size || 1;
    // Batch de 4 por operador para que el "pulso" sea significativo pero no sature
    const maxBatchSize = Math.max(4, numOperators * 4);

    // Ciclar a través de las 180+ alertas usando un offset para no repetir siempre las mismas
    const sorted = unattended.sort((a, b) => new Date(a.activatedAt) - new Date(b.activatedAt));
    if (reminderBacklogOffset >= sorted.length) reminderBacklogOffset = 0;

    const prioritized = sorted.slice(reminderBacklogOffset, reminderBacklogOffset + maxBatchSize);
    reminderBacklogOffset += maxBatchSize;

    const now = new Date();
    // En el pulso, las alertas llegan pegadas (cada 5s) para que se sientan como un "bloque" de aviso
    const internalStagger = 5000;

    console.log(`💓 Pulso de Recordatorio: Enviando ${prioritized.length} alertas. Siguiente pausa: ${PULSE_OFF_INTERVALS[currentPulseIndex]}min.`);

    const formatDuration = (ms) => {
      const seconds = Math.floor((ms / 1000) % 60);
      const minutes = Math.floor((ms / (1000 * 60)) % 60);
      const hours = Math.floor((ms / (1000 * 60 * 60)) % 24);
      const days = Math.floor(ms / (1000 * 60 * 60 * 24));
      const parts = [];
      if (days > 0) parts.push(`${days}d`);
      if (hours > 0) parts.push(`${hours}h`);
      if (minutes > 0) parts.push(`${minutes}m`);
      if (seconds > 0 || parts.length === 0) parts.push(`${seconds}s`);
      return parts.join(' ');
    };

    prioritized.forEach((emergency, index) => {
      setTimeout(() => {
        const activatedAt = new Date(emergency.activatedAt);
        const diffMs = now - activatedAt;
        const durationStr = formatDuration(diffMs);

        dashboardNamespace.emit('message', {
          type: 'new_notification',
          notification: {
            id: `reminder_${emergency.id}`,
            type: diffMs > 300000 ? 'error' : 'emergency', // Rojo si lleva > 5min
            title: diffMs > 300000 ? '🚨 SLA EXCEDIDO' : 'RECORDATORIO',
            message: `Alerta #${emergency.id.split('_')[1] || emergency.id.substring(0, 6)} sin atención hace ${durationStr}.`,
            emergency: emergency,
            timestamp: now.toISOString()
          }
        });
      }, index * internalStagger);
    });

    // Programar la siguiente ráfaga según la secuencia de pausas
    const nextPauseMin = PULSE_OFF_INTERVALS[currentPulseIndex];
    currentPulseIndex = (currentPulseIndex + 1) % PULSE_OFF_INTERVALS.length;

    setTimeout(runReminderCycle, nextPauseMin * 60 * 1000);

  } catch (error) {
    console.error('❌ Error en Monitor Sincro-Pulsado:', error);
    setTimeout(runReminderCycle, 60000); // Reintentar en 1min si hay error
  }
}

// Iniciar el ciclo de recordatorios
setTimeout(runReminderCycle, 5000);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚨 Servidor de Emergencias ejecutándose en puerto ${PORT}`);
  console.log(`📱 WebSocket disponible en ws://localhost:${PORT}`);
  console.log(`🌐 Dashboard disponible en http://localhost:${PORT}`);
});
