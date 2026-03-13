const jwt = require('jsonwebtoken');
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
        return next(new Error('Acceso denegado: Token no proporcionado'));
      }

      try {
        const decoded = jwt.verify(token, JWT_SECRET);
        socket.user = decoded;
        next();
      } catch (err) {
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
          const resolved = await emergencyService.resolveEmergency(data.emergencyId, data.notes);
          if (resolved) {
            this.notifyDashboard('emergency_resolved', { emergency: resolved });
            this.notifyMobile('emergency_status_update', { emergencyId: data.emergencyId, status: 'resolved' });
          }
          break;

        // Add other cases (cancel, attend, assign, comment)
        case 'emergency_cancel':
          const cancelled = await emergencyService.cancelEmergency(data.emergencyId, data.notes);
          if (cancelled) {
            this.notifyDashboard('emergency_cancelled', { emergency: cancelled });
            this.notifyMobile('emergency_status_update', { emergencyId: data.emergencyId, status: 'cancelled' });
          }
          break;

        case 'emergency_attend':
          const attending = await emergencyService.attendEmergency(data.emergencyId, data.operator, data.notes);
          if (attending) {
            this.notifyDashboard('emergency_attended', { emergency: attending });
            this.notifyMobile('emergency_status_update', { emergencyId: data.emergencyId, status: 'attending' });
          }
          break;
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
      }
    } catch (error) {
      logger.error('❌ Error processing mobile message:', error);
    }
  }

  // --- Helpers ---
  notifyDashboard(type, data) {
    this.dashboardNamespace.emit('message', { type, ...data });
  }

  notifyMobile(type, data) {
    this.mobileNamespace.emit('message', { type, ...data });
  }
}

module.exports = SocketHandler;
