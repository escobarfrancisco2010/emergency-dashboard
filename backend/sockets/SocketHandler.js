const jwt = require('jsonwebtoken');
const FirebaseModel = require('../models/FirebaseModel');
const AuditModel = require('../models/AuditModel');
const emergencyService = require('../services/EmergencyService');
const pushNotificationService = require('../services/PushNotificationService');
const { socketMessageSchema } = require('../validators/SocketMessageValidator');
const logger = require('../services/LoggerService');

const JWT_SECRET = process.env.JWT_SECRET || 'emergency_dashboard_secret_key_2024';

class SocketHandler {
  constructor(io) {
    this.io = io;
    this.dashboardNamespace = io.of('/dashboard');
    this.mobileNamespace = io.of('/mobile');
    this.init();
  }

  init() {
    // Middleware de autenticación para el Dashboard
    this.dashboardNamespace.use((socket, next) => {
      logger.info(`🔒 Verifying dashboard connection: ${socket.id}`);
      const token = socket.handshake.auth.token;
      
      if (!token) {
        logger.error(`❌ Dashboard connection rejected: No token provided (${socket.id})`);
        return next(new Error('Acceso denegado: Token no proporcionado'));
      }

      try {
        const decoded = jwt.verify(token, JWT_SECRET);
        socket.user = decoded;
        logger.info(`✅ Dashboard connection authorized: ${socket.id} (User: ${decoded.username})`);
        next();
      } catch (err) {
        logger.error(`❌ Dashboard connection rejected: Invalid token (${socket.id}) - Error: ${err.message}`);
        next(new Error('Acceso denegado: Token inválido'));
      }
    });

    this.dashboardNamespace.on('connection', (socket) => this.handleDashboardConnection(socket));
    this.mobileNamespace.on('connection', (socket) => this.handleMobileConnection(socket));
  }

  // --- Dashboard ---
  async handleDashboardConnection(socket) {
    logger.info(`🔌 New Dashboard connected: ${socket.id}`);

    // Enviar datos iniciales
    try {
      const activeEmergencies = emergencyService.getActiveEmergencies();
      const recentEmergencies = await emergencyService.getAllEmergencies(1, 300);
      const stats = await emergencyService.getStats();
      
      socket.emit('message', {
        type: 'dashboard_connected',
        activeEmergencies: activeEmergencies,
        recentEmergencies: recentEmergencies,
        ...stats
      });
    } catch (error) {
      logger.error('❌ Error enviando datos iniciales:', error);
    }

    socket.on('message', (data) => this.handleDashboardMessage(data, socket));
  }

  async handleDashboardMessage(data, socket) {
    logger.info(`📨 Dashboard message received: ${data.type}`);
    
    // Validar mensaje con Zod
    const validation = socketMessageSchema.safeParse(data);
    if (!validation.success) {
      logger.error('❌ Error de validación socket (dashboard):', validation.error.format());
      return socket.emit('error', { message: 'Formato de mensaje inválido', details: validation.error.format() });
    }

    const ipAddress = socket.handshake.address || socket.handshake.headers['x-forwarded-for'];

    try {
      switch (data.type) {
        case 'request_initial_data':
          const activeEmergenciesRefresh = emergencyService.getActiveEmergencies();
          const recentEmergenciesRefresh = await emergencyService.getAllEmergencies(1, 300);
          const statsRefresh = await emergencyService.getStats();
          socket.emit('message', {
            type: 'dashboard_connected',
            activeEmergencies: activeEmergenciesRefresh,
            recentEmergencies: recentEmergenciesRefresh,
            ...statsRefresh
          });
          break;

        case 'emergency_resolve':
        case 'emergency_resolve_pending':
          // 1. Cambiar estado a pending_confirmation en el backend
          const pendingResolve = await emergencyService.setPendingConfirmation(
            data.emergencyId, 
            'resolve', 
            data.notes,
            socket.user?.username || 'Operador'
          );
          if (pendingResolve) {
            // Auditoría
            await AuditModel.create({
              userId: socket.user?.id || 'unknown',
              username: socket.user?.username || 'Operador',
              action: 'emergency_resolve_request',
              resource: 'emergencies',
              details: `Solicitud de resolución para emergencia ${data.emergencyId}`,
              success: true,
              ipAddress
            });

            // 2. Notificar al móvil
            this.notifyMobile('emergency_finalization_request', { 
              type: 'emergency_finalization_request',
              emergencyId: data.emergencyId, 
              action: 'resolve',
              notes: data.notes || '' 
            });
            // 3. Notificar al dashboard el cambio de estado (para que la UI sepa que es pending)
            this.notifyDashboard('comment_added', { emergency: pendingResolve });
            this.notifyDashboard('emergency_attended', { emergency: pendingResolve }); 

            // 4. Enviar NOTIFICACIÓN PUSH al móvil
            pushNotificationService.sendFinalizationRequest(data.emergencyId, 'resolve');
          }
          break;

        case 'emergency_cancel':
          // 1. Cambiar estado a pending_confirmation
          const pendingCancel = await emergencyService.setPendingConfirmation(
            data.emergencyId, 
            'cancel', 
            data.notes,
            socket.user?.username || 'Operador'
          );
          if (pendingCancel) {
            // Auditoría
            await AuditModel.create({
              userId: socket.user?.id || 'unknown',
              username: socket.user?.username || 'Operador',
              action: 'emergency_cancel_request',
              resource: 'emergencies',
              details: `Solicitud de cancelación para emergencia ${data.emergencyId}`,
              success: true,
              ipAddress
            });

            this.notifyMobile('emergency_finalization_request', { 
              type: 'emergency_finalization_request',
              emergencyId: data.emergencyId, 
              action: 'cancel',
              notes: data.notes || '' 
            });
            this.notifyDashboard('comment_added', { emergency: pendingCancel });
            this.notifyDashboard('emergency_attended', { emergency: pendingCancel });

            // 4. Enviar NOTIFICACIÓN PUSH al móvil
            pushNotificationService.sendFinalizationRequest(data.emergencyId, 'cancel');
          }
          break;

        case 'emergency_attend':
          const attending = await emergencyService.attendEmergency(data.emergencyId, data.operator, data.notes);
          if (attending) {
            // Auditoría
            await AuditModel.create({
              userId: socket.user?.id || 'unknown',
              username: socket.user?.username || 'Operador',
              action: 'emergency_attend',
              resource: 'emergencies',
              details: `Inicio de atención para emergencia ${data.emergencyId}`,
              success: true,
              ipAddress
            });

            this.notifyDashboard('emergency_attended', { emergency: attending });
            this.notifyMobile('emergency_status_update', { emergencyId: data.emergencyId, status: 'attending' });
            
            // Push Notification
            pushNotificationService.sendStatusUpdate(data.emergencyId, 'attending', data.notes || 'Un operador ha iniciado la atención de su reporte.');
          }
          break;

        case 'emergency_comment':
          const commented = await emergencyService.addComment(data.emergencyId, data.operator, data.text);
          if (commented) {
             // Auditoría
             await AuditModel.create({
              userId: socket.user?.id || 'unknown',
              username: socket.user?.username || 'Operador',
              action: 'emergency_comment',
              resource: 'emergencies',
              details: `Comentario agregado a emergencia ${data.emergencyId}: ${data.text.substring(0, 30)}...`,
              success: true,
              ipAddress
            });

             this.notifyDashboard('comment_added', { emergency: commented.emergency });
          }
          break;

        case 'dashboard_response': {
          // 1. Siempre registrar el mensaje en la cronología (comentarios)
          const commentResult = await emergencyService.addComment(
            data.emergencyId, 
            socket.user?.username || 'Operador Central', 
            `RESPUESTA RÁPIDA: ${data.message}`
          );

          let finalEmergency = commentResult?.emergency;

          // 2. Si la emergencia está "activa", cambiarla a "atendiendo" automáticamente
          if (finalEmergency && finalEmergency.status === 'active') {
            const attendingEmergency = await emergencyService.attendEmergency(
              data.emergencyId,
              socket.user?.username || 'Operador Central',
              `Iniciado por respuesta rápida: ${data.message}`
            );
            if (attendingEmergency) {
              finalEmergency = attendingEmergency;
              // Notificar cambio de estado al dashboard
              this.notifyDashboard('emergency_attended', { emergency: finalEmergency });
              // Notificar cambio de estado al móvil
              this.notifyMobile('emergency_status_update', { 
                emergencyId: data.emergencyId, 
                status: 'attending',
                message: 'El operador ha iniciado la gestión de su alerta.'
              });
            }
          }

          // 3. Notificar el comentario al dashboard (para actualizar cronología)
          if (finalEmergency) {
             this.notifyDashboard('comment_added', { emergency: finalEmergency });
          }

          // 4. Enviar la respuesta al móvil (vibración y mensaje UI)
          this.notifyMobile('dashboard_response', data);

          // 5. Enviar NOTIFICACIÓN PUSH (para usuarios en background)
          pushNotificationService.sendDashboardResponse(data.emergencyId, data.message);
          break;
        }

        case 'emergency_force_resolve': {
          const forceResolved = await emergencyService.resolveEmergency(data.emergencyId, data.notes || 'Cierre forzado por el operador.');
          if (forceResolved) {
            // Auditoría
            await AuditModel.create({
              userId: socket.user?.id || 'unknown',
              username: socket.user?.username || 'Operador',
              action: 'emergency_force_resolve',
              resource: 'emergencies',
              details: `Resolución forzada para emergencia ${data.emergencyId}`,
              success: true,
              ipAddress
            });

            this.notifyDashboard('emergency_resolved', { emergency: forceResolved });
            this.notifyMobile('emergency_status_update', { 
              emergencyId: data.emergencyId, 
              status: 'resolved',
              message: 'Su alerta ha sido finalizada por el centro de comando.'
            });

            // Push Notification
            pushNotificationService.sendStatusUpdate(data.emergencyId, 'resolved', data.notes || 'Emergencia finalizada por el operador.');
          }
          break;
        }

        case 'emergency_force_cancel': {
          const forceCancelled = await emergencyService.cancelEmergency(data.emergencyId, data.notes || 'Anulación forzada por el operador.');
          if (forceCancelled) {
             // Auditoría
             await AuditModel.create({
              userId: socket.user?.id || 'unknown',
              username: socket.user?.username || 'Operador',
              action: 'emergency_force_cancel',
              resource: 'emergencies',
              details: `Anulación forzada para emergencia ${data.emergencyId}`,
              success: true,
              ipAddress
            });

            this.notifyDashboard('emergency_cancelled', { emergency: forceCancelled });
            this.notifyMobile('emergency_status_update', { 
              emergencyId: data.emergencyId, 
              status: 'cancelled',
              message: 'Su alerta ha sido anulada por el centro de comando.'
            });

            // Push Notification
            pushNotificationService.sendStatusUpdate(data.emergencyId, 'cancelled', data.notes || 'Emergencia anulada por el operador.');
          }
          break;
        }

        case 'emergency_reject_finalization': {
          const rejectedReq = await emergencyService.rejectFinalization(data.emergencyId, 'Cancelado por el operador (Re-atención)');
          if (rejectedReq) {
             // Auditoría
             await AuditModel.create({
              userId: socket.user?.id || 'unknown',
              username: socket.user?.username || 'Operador',
              action: 'emergency_cancel_closure_request',
              resource: 'emergencies',
              details: `Solicitud de cierre cancelada por operador para ${data.emergencyId}`,
              success: true,
              ipAddress
            });

            this.notifyDashboard('comment_added', { emergency: rejectedReq });
            this.notifyDashboard('emergency_attended', { emergency: rejectedReq });
            
            this.notifyMobile('emergency_status_update', { 
              emergencyId: data.emergencyId, 
              status: 'attending',
              message: 'El operador ha cancelado la solicitud de cierre. La alerta continúa activa.'
            });
          }
          break;
        }
      }
    } catch (error) {
      logger.error('❌ Error procesando mensaje dashboard:', error);
    }
  }

  // --- Mobile ---
  handleMobileConnection(socket) {
    logger.info(`📱 Mobile app connected: ${socket.id}`);
    
    socket.emit('message', {
      type: 'mobile_connected',
      timestamp: new Date().toISOString()
    });

    socket.on('message', (data) => this.handleMobileMessage(data, socket));
  }

  async handleMobileMessage(data, socket) {
    logger.info(`📨 Mobile app message received: ${data.type}`);

    // Validar mensaje con Zod
    const validation = socketMessageSchema.safeParse(data);
    if (!validation.success) {
      logger.error('❌ Socket validation error (mobile):', validation.error.format());
      return socket.emit('error', { message: 'Formato de mensaje inválido' });
    }

    try {
      switch (data.type) {
        case 'emergency_activated':
          const emergency = await emergencyService.createEmergency(data);
          this.notifyDashboard('emergency_activated', { emergency });
          
          // Ack to mobile
          socket.emit('message', {
            type: 'dashboard_response',
            responseType: 'dashboard_ack',
            trackingId: data.trackingId,
            emergencyId: emergency.id,
            message: 'Emergencia recibida'
          });

          // Push Notification (Confirmation)
          pushNotificationService.sendNotification(emergency.id, 'dashboard_ack', 'ALERTA RECIBIDA 🚨', 'Su reporte ha sido recibido y está siendo procesado.');
          break;

        case 'location_update':
          const updated = await emergencyService.updateLocation(data.emergencyId, data.location);
          if (updated) {
            this.notifyDashboard('location_update', { emergency: updated });
          }
          break;

        case 'mobile_reinforcements_request':
          const reinforcementsRequest = await emergencyService.requestReinforcements(
            data.emergencyId, 
            'Móvil (App)', 
            data.message || 'El dispositivo móvil solicita asistencia inmediata adicional.'
          );
          if (reinforcementsRequest) {
            this.notifyDashboard('comment_added', { emergency: reinforcementsRequest.emergency });
            this.notifyDashboard('mobile_reinforcements_request', { 
               ...data, 
               emergency: reinforcementsRequest.emergency 
            });

            // Push Notification
            pushNotificationService.sendNotification(data.emergencyId, 'reinforcements_ack', 'REFUERZOS SOLICITADOS', 'Su solicitud de asistencia adicional ha sido recibida.');
          }
          break;

        case 'emergency_cancelled':
          const userCancelled = await emergencyService.cancelEmergency(data.emergencyId, data.reason || 'Cancelado por el usuario');
          if (userCancelled) {
            this.notifyDashboard('emergency_cancelled', { emergency: userCancelled });
          }
          break;

        case 'emergency_finalization_confirmed':
          if (data.action === 'cancel') {
            const cancelled = await emergencyService.cancelEmergency(data.emergencyId, data.notes);
            if (cancelled) {
              this.notifyDashboard('emergency_cancelled', { emergency: cancelled });
            }
          } else {
            const resolved = await emergencyService.resolveEmergency(data.emergencyId, data.notes);
            if (resolved) {
              this.notifyDashboard('emergency_resolved', { emergency: resolved });
            }
          }
          break;

        case 'emergency_finalization_rejected':
          const rejected = await emergencyService.rejectFinalization(data.emergencyId, data.reason);
          if (rejected) {
            // Notificar el comentario al dashboard (para actualizar cronología)
            this.notifyDashboard('comment_added', { emergency: rejected });
            // Notificar el cambio de estado (que volvió a 'attending')
            this.notifyDashboard('emergency_attended', { emergency: rejected });
            
            // Enviar una notificación visual al dashboard
            this.notifyDashboard('new_notification', {
              notification: {
                type: 'warning',
                title: 'Cierre Rechazado',
                message: `El usuario ha rechazado la solicitud de cierre para la emergencia ${data.emergencyId.includes('_') ? data.emergencyId.split('_').slice(1).join('_') : data.emergencyId}. Motivo: ${data.reason || 'Sin especificar'}.`,
                emergency: rejected,
                severity: 'warning'
              }
            });
          }
          break;
      }
    } catch (error) {
      logger.error('❌ Error processing mobile message:', error);
    }
  }

  // --- Helpers ---
  async notifyDashboard(type, data) {
    const stats = await emergencyService.getStats();
    this.dashboardNamespace.emit('message', { type, ...data, ...stats });
    
    // Si el mensaje es de tipo notificación, guardarlo en Firestore
    if (type === 'new_notification' || (data && data.type === 'notification')) {
      FirebaseModel.saveNotification({
        type: type,
        title: data.title || 'Alerta de Sistema',
        message: data.message || '',
        emergencyId: data.emergencyId || (data.emergency ? data.emergency.id : null),
        timestamp: new Date().toISOString()
      }).catch(err => logger.error('❌ Error guardando notificación en Firebase:', err));
    }
  }

  notifyMobile(type, data) {
    this.mobileNamespace.emit('message', { type, ...data });
  }
}

module.exports = SocketHandler;
