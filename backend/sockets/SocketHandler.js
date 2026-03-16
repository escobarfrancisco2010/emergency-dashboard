const jwt = require('jsonwebtoken');
const FirebaseModel = require('../models/FirebaseModel');
const emergencyService = require('../services/EmergencyService');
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
      const allEmergencies = await emergencyService.getAllEmergencies(1, 10);
      const stats = await emergencyService.getStats();
      
      socket.emit('message', {
        type: 'dashboard_connected',
        activeEmergencies: allEmergencies,
        ...stats
      });
    } catch (error) {
      console.error('❌ Error enviando datos iniciales:', error);
    }

    socket.on('message', (data) => this.handleDashboardMessage(data, socket));
  }

  async handleDashboardMessage(data, socket) {
    logger.info(`📨 Dashboard message received: ${data.type}`);
    
    // Validar mensaje con Zod
    const validation = socketMessageSchema.safeParse(data);
    if (!validation.success) {
      console.error('❌ Error de validación socket (dashboard):', validation.error.format());
      return socket.emit('error', { message: 'Formato de mensaje inválido', details: validation.error.format() });
    }

    try {
      switch (data.type) {
        case 'request_initial_data':
          const allEmergencies = await emergencyService.getAllEmergencies(data.page || 1, data.limit || 10);
          const stats = await emergencyService.getStats();
          socket.emit('message', {
            type: 'dashboard_connected',
            activeEmergencies: allEmergencies,
            ...stats
          });
          break;

        case 'emergency_resolve':
          // Enviar solicitud de confirmación al móvil en lugar de resolver directamente
          this.notifyMobile('emergency_finalization_request', { 
            type: 'emergency_finalization_request',
            emergencyId: data.emergencyId, 
            action: 'resolve',
            notes: data.notes || '' 
          });
          // Notificar al dashboard que está pendiente de confirmación
          this.notifyDashboard('comment_added', { 
            emergency: await emergencyService.addComment(data.emergencyId, 'Sistema', 'Solicitud de finalización enviada al usuario (Espera de confirmación).') 
          });
          break;

        // Add other cases (cancel, attend, assign, comment)
        case 'emergency_cancel':
          // Enviar solicitud de confirmación al móvil
          this.notifyMobile('emergency_finalization_request', { 
            type: 'emergency_finalization_request',
            emergencyId: data.emergencyId, 
            action: 'cancel',
            notes: data.notes || '' 
          });
          // Notificar al dashboard
          this.notifyDashboard('comment_added', { 
            emergency: await emergencyService.addComment(data.emergencyId, 'Sistema', 'Solicitud de anulación enviada al usuario (Espera de confirmación).') 
          });
          break;

        case 'emergency_attend':
          const attending = await emergencyService.attendEmergency(data.emergencyId, data.operator, data.notes);
          if (attending) {
            this.notifyDashboard('emergency_attended', { emergency: attending });
            this.notifyMobile('emergency_status_update', { emergencyId: data.emergencyId, status: 'attending' });
          }
          break;

        case 'emergency_comment':
          const commented = await emergencyService.addComment(data.emergencyId, data.operator, data.text);
          if (commented) {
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
          break;
        }
      }
    } catch (error) {
      console.error('❌ Error procesando mensaje dashboard:', error);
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
          const rejected = await emergencyService.addComment(data.emergencyId, 'Usuario', `🛑 RECHAZÓ LA FINALIZACIÓN: ${data.reason || 'Sin motivo'}`);
          if (rejected) {
            this.notifyDashboard('comment_added', { emergency: rejected.emergency });
          }
          break;
      }
    } catch (error) {
      logger.error('❌ Error processing mobile message:', error);
    }
  }

  // --- Helpers ---
  notifyDashboard(type, data) {
    this.dashboardNamespace.emit('message', { type, ...data });
    
    // Si el mensaje es de tipo notificación, guardarlo en Firestore
    if (type === 'new_notification' || (data && data.type === 'notification')) {
      FirebaseModel.saveNotification({
        type: type,
        title: data.title || 'Alerta de Sistema',
        message: data.message || '',
        emergencyId: data.emergencyId || (data.emergency ? data.emergency.id : null),
        timestamp: new Date().toISOString()
      }).catch(err => console.error('❌ Error guardando notificación en Firebase:', err));
    }
  }

  notifyMobile(type, data) {
    this.mobileNamespace.emit('message', { type, ...data });
  }
}

module.exports = SocketHandler;
