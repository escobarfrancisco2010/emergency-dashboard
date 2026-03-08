const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');
const path = require('path');
const EmergencyDatabase = require('./database');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3001;

// Configurar WebSocket Server con opciones para Render
const wss = new WebSocket.Server({
  server,
  clientTracking: true,
  perMessageDeflate: false
});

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

// WebSocket connections de apps móviles
let mobileConnections = new Set();

// Manejar conexiones WebSocket
wss.on('connection', (ws, req) => {
  console.log('🔌 Nueva conexión WebSocket desde:', req.socket.remoteAddress);
  console.log('📱 URL de conexión:', req.url);
  console.log('🌐 Headers:', req.headers);

  // Si es conexión del dashboard
  if (req.url === '/dashboard') {
    dashboardConnections.add(ws);
    console.log('✅ Dashboard conectado. Total:', dashboardConnections.size);

    // Cargar TODAS las emergencias desde la base de datos para mostrar el historial completo en el mapa
    db.getAllEmergencies().then(async (allEmergencies) => {
      // De igual modo poblar el cache en memoria de las que sí están activas
      await loadActiveEmergenciesFromDB();

      // Obtener estadísticas completas desde BD
      const stats = await db.getStats();
      console.log('📊 Estadísticas obtenidas de BD:', stats);

      // Enviar estado actual enviando el total del log
      const message = {
        type: 'dashboard_connected',
        activeEmergencies: allEmergencies,
        total: stats.total,
        active: stats.active,
        attending: stats.attending,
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
    mobileConnections.add(ws);
    console.log('📱 Total apps móviles conectadas:', mobileConnections.size);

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
      mobileConnections.delete(ws);
      console.log('🔌 App móvil desconectada. Total:', mobileConnections.size);
    });

    ws.on('error', (error) => {
      console.error('❌ Error en conexión móvil:', error);
    });
  }
});

// Manejar mensajes de la app móvil
function handleMobileMessage(data, ws) {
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
      handleEmergencyActivated(data, ws);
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
async function handleRequestInitialData(ws) {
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

    ws.send(JSON.stringify(message));
    console.log('📤 Datos iniciales enviados al dashboard con historial de notificaciones');

  } catch (error) {
    console.error('❌ Error enviando datos iniciales:', error);
  }
}

// Manejar mensajes del dashboard
function handleDashboardMessage(data, ws) {
  console.log('📬 [WebSocket] Mensaje recibido del dashboard:', JSON.stringify(data));
  console.log('➡️ Procesando tipo:', data.type);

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

    case 'simulate_emergency':
      console.log('🧪 Solicitud de simulación de emergencia desde dashboard');
      handleEmergencyActivated(data, ws);
      break;

    case 'emergency_comment':
      handleEmergencyComment(data);
      break;

    default:
      console.log('Tipo de mensaje del dashboard no reconocido:', data.type);
  }
}

// Manejar activación de emergencia
async function handleEmergencyActivated(data, ws) {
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

    // Notificar al dashboard
    console.log('📡 Notificando al dashboard web...');
    const notification = {
      type: 'emergency',
      title: 'Nueva Emergencia',
      message: `${emergency.triggerType === 'panic_button' ? '🚨' : '⚠️'} Alerta activada por ${emergency.userProfile?.fullName || 'Usuario'}`,
      emergency: emergency,
      timestamp: emergency.activatedAt
    };

    await db.createNotification(notification);

    notifyDashboard({
      type: 'emergency_activated',
      emergency: emergency,
      notification: notification,
      total: stats.total,
      active: stats.active,
      attending: stats.attending,
      resolved: stats.resolved,
      cancelled: stats.cancelled
    });

    // Enviar respuesta específica al móvil si hay tracking bilateral
    if (trackingId && ws) {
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
        ws.send(JSON.stringify(mobileResponse));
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

      // Notificar al dashboard
      const notification = {
        type: 'success',
        title: 'Emergencia Resuelta',
        message: `La alerta ${emergency.id.split('-')[0]} ha sido finalizada correctamente por ${emergency.attendingOperator || 'el sistema'}.`,
        emergency: emergency,
        timestamp: emergency.resolvedAt
      };

      await db.createNotification(notification);

      notifyDashboard({
        type: 'emergency_resolved',
        emergency: emergency,
        notification: notification,
        total: stats.total,
        active: stats.active,
        attending: stats.attending,
        resolved: stats.resolved,
        cancelled: stats.cancelled,
        // Enviar datos actualizados de analíticas
        analyticsUpdate: {
          timeRangeData: trends,
          responseTimeData: responseTimes,
          locationData: locations,
          triggerTypeData: triggerTypes,
          totalStats: generalStats
        }
      });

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

      // Notificar al dashboard
      const notification = {
        type: 'error',
        title: 'Emergencia Anulada',
        message: `La alerta ${emergency.id.split('-')[0]} fue cancelada: ${emergency.cancellationReason || 'Sin motivo'}.`,
        emergency: emergency,
        timestamp: emergency.cancelledAt
      };

      await db.createNotification(notification);

      notifyDashboard({
        type: 'emergency_cancelled',
        emergency: emergency,
        notification: notification,
        total: stats.total,
        active: stats.active,
        attending: stats.attending,
        resolved: stats.resolved,
        cancelled: stats.cancelled,
        // Enviar datos actualizados de analíticas
        analyticsUpdate: {
          timeRangeData: trends,
          locationData: locations,
          triggerTypeData: triggerTypes,
          totalStats: generalStats
        }
      });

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

      // Notificar al dashboard
      const notification = {
        type: 'info',
        title: 'Gestión Iniciada',
        message: `El operador ${emergency.assignedOperator} ha comenzado a atender la alerta ${emergency.id.split('-')[0]}.`,
        emergency: emergency,
        timestamp: emergency.attendingAt
      };

      await db.createNotification(notification);

      notifyDashboard({
        type: 'emergency_attended',
        emergency: emergency,
        notification: notification,
        total: stats.total,
        active: stats.active,
        attending: stats.attending,
        resolved: stats.resolved,
        cancelled: stats.cancelled,
        // Enviar datos actualizados de analíticas
        analyticsUpdate: {
          timeRangeData: trends,
          totalStats: generalStats
        }
      });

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
async function saveAndNotify(notification) {
  try {
    await db.createNotification(notification);
    notifyDashboard({
      type: 'new_notification',
      notification: notification
    });
  } catch (error) {
    console.error('❌ Error en saveAndNotify:', error);
  }
}

function notifyDashboard(data) {
  console.log('📡 Notificando a', dashboardConnections.size, 'conexiones del dashboard');
  console.log('📨 Tipo de mensaje:', data.type);
  console.log('📊 Contenido:', {
    type: data.type,
    emergencyId: data.emergency?.id,
    total: data.total,
    active: data.active,
    connections: dashboardConnections.size
  });

  if (dashboardConnections.size === 0) {
    console.log('⚠️ No hay conexiones activas del dashboard. El mensaje no se enviará.');
    return;
  }

  const message = JSON.stringify(data);
  let sentCount = 0;

  dashboardConnections.forEach(ws => {
    if (ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(message);
        sentCount++;
      } catch (error) {
        console.error('❌ Error enviando mensaje al dashboard:', error);
      }
    } else {
      console.log('⚠️ Conexión del dashboard no está lista:', ws.readyState);
    }
  });

  console.log(`✅ Mensaje enviado a ${sentCount}/${dashboardConnections.size} conexiones del dashboard`);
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

  let sentToMobile = false;

  // Buscar la conexión móvil específica (esto es simplificado - en producción necesitarías mapear conexiones)
  mobileConnections.forEach(ws => {
    if (ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(JSON.stringify(mobileResponse));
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

// Notificar a todas las apps móviles conectadas
function notifyMobile(data) {
  console.log('📱 Notificando a', mobileConnections.size, 'apps móviles');
  console.log('📨 Tipo de mensaje:', data.type);
  console.log('📊 Contenido:', {
    type: data.type,
    emergencyId: data.emergency?.id,
    status: data.emergency?.status
  });

  if (mobileConnections.size === 0) {
    console.log('⚠️ No hay apps móviles conectadas. El mensaje no se enviará.');
    return;
  }

  const message = JSON.stringify(data);
  let sentCount = 0;

  mobileConnections.forEach(ws => {
    if (ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(message);
        sentCount++;
      } catch (error) {
        console.error('❌ Error enviando mensaje a app móvil:', error);
      }
    } else {
      console.log('⚠️ Conexión móvil no está lista:', ws.readyState);
    }
  });

  console.log(`✅ Mensaje enviado a ${sentCount}/${mobileConnections.size} apps móviles`);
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
server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚨 Servidor de Emergencias ejecutándose en puerto ${PORT}`);
  console.log(`📱 WebSocket disponible en ws://localhost:${PORT}`);
  console.log(`🌐 Dashboard disponible en http://localhost:${PORT}`);
});
