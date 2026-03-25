const emergencyService = require('./EmergencyService');
const logger = require('./LoggerService');

class ReminderService {
  constructor(socketHandler) {
    this.socketHandler = socketHandler;
    this.pulseIntervals = [5, 10, 3, 7]; // minutes
    this.currentPulseIndex = 0;
    this.backlogOffset = 0;
  }

  start() {
    logger.info('💓 Reminder Service started');
    // Ciclo de recordatorios (SLA pulses)
    setTimeout(() => this.runCycle(), 5000);
    // Ciclo de tiempo agotado (Más frecuente para auto-resolución)
    setTimeout(() => this.runTimeoutCycle(), 10000);
  }

  async runCycle() {
    try {
      const active = emergencyService.getActiveEmergencies();
      if (active.length === 0) {
        setTimeout(() => this.runCycle(), 60000);
        return;
      }

      // Logic from server.js
      const numOperators = this.socketHandler.dashboardNamespace.sockets.size || 1;
      const maxBatchSize = Math.max(4, numOperators * 4);

      const sorted = active.sort((a, b) => new Date(a.activatedAt) - new Date(b.activatedAt));
      if (this.backlogOffset >= sorted.length) this.backlogOffset = 0;

      const prioritized = sorted.slice(this.backlogOffset, this.backlogOffset + maxBatchSize);
      this.backlogOffset += maxBatchSize;

      const now = new Date();
      const internalStagger = 5000;

      logger.info(`💓 Reminder Pulse: Sending ${prioritized.length} alerts.`);

      prioritized.forEach((emergency, index) => {
        setTimeout(() => {
          const activatedAt = new Date(emergency.activatedAt);
          const diffMs = now - activatedAt;
          const durationStr = this.formatDuration(diffMs);

          this.socketHandler.notifyDashboard('new_notification', {
            notification: {
              id: `reminder_${emergency.id}`,
              type: diffMs > 300000 ? 'error' : 'emergency',
              title: diffMs > 300000 ? '🚨 SLA EXCEDIDO' : 'RECORDATORIO',
              message: `Alerta #${emergency.id.includes('_') ? emergency.id.split('_').slice(1).join('_') : emergency.id.substring(0, 6)} sin atención hace ${durationStr}.`,
              emergency: emergency,
              timestamp: now.toISOString()
            }
          });
        }, index * internalStagger);
      });

      const nextPauseMin = this.pulseIntervals[this.currentPulseIndex];
      this.currentPulseIndex = (this.currentPulseIndex + 1) % this.pulseIntervals.length;

      setTimeout(() => this.runCycle(), nextPauseMin * 60 * 1000);
    } catch (error) {
      logger.error('❌ Error in Reminder Service:', error);
      setTimeout(() => this.runCycle(), 60000);
    }
  }

  formatDuration(ms) {
    const seconds = Math.floor((ms / 1000) % 60);
    const minutes = Math.floor((ms / (1000 * 60)) % 60);
    const hours = Math.floor((ms / (1000 * 60 * 60)) % 24);
    const parts = [];
    if (hours > 0) parts.push(`${hours}h`);
    if (minutes > 0) parts.push(`${minutes}m`);
    parts.push(`${seconds}s`);
    return parts.join(' ');
  }

  /**
   * Ciclo dedicado a revisar los tiempos agotados para auto-resolución (cierre automático).
   */
  async runTimeoutCycle() {
    try {
      const active = emergencyService.getActiveEmergencies();
      if (active.length > 0) {
        await this.checkTimeouts(active);
      }
    } catch (error) {
      logger.error('❌ Error in Timeout Cycle:', error);
    } finally {
      // Re-programar cada 30 segundos
      setTimeout(() => this.runTimeoutCycle(), 30000);
    }
  }

  /**
   * Revisa emergencias en 'pending_confirmation' y las auto-finaliza si el tiempo se ha agotado.
   */
  async checkTimeouts(emergencies) {
    const gracePeriodMs = parseInt(process.env.GRACE_PERIOD_MS) || 180000; // 3 minutos (env o 180s)
    const now = new Date();

    const pending = emergencies.filter(e => e.status === 'pending_confirmation');
    
    if (pending.length > 0) {
      logger.info(`⏰ Checking Timeouts for ${pending.length} pending emergencies...`);
    }

    for (const emergency of pending) {
      const updatedAtStr = emergency.updatedAt || emergency.timestamp;
      const updatedAt = new Date(updatedAtStr);
      const diffMs = now - updatedAt;

      if (diffMs > gracePeriodMs) {
        logger.info(`⏰ Tiempo agotado para la confirmación de ${emergency.id} (${Math.floor(diffMs/1000)}s > ${Math.floor(gracePeriodMs/1000)}s). Auto-finalizando...`);
        
        try {
          const resolved = await emergencyService.autoResolve(emergency.id);
          if (resolved) {
            // Notificar al Dashboard que la emergencia se resolvió
            this.socketHandler.notifyDashboard('emergency_attended', { emergency: resolved });
            this.socketHandler.notifyDashboard('comment_added', { emergency: resolved });
            
            // Notificar al móvil (por si acaso sigue abierta la app)
            this.socketHandler.notifyMobile('emergency_status_update', { 
              emergencyId: resolved.id, 
              status: resolved.status,
              message: 'La alerta ha sido finalizada automáticamente por tiempo agotado.'
            });
          }
        } catch (err) {
          logger.error(`❌ Error en auto-resolución de ${emergency.id}:`, err);
        }
      }
    }
  }
}

module.exports = ReminderService;
