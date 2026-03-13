const emergencyService = require('./EmergencyService');

class ReminderService {
  constructor(socketHandler) {
    this.socketHandler = socketHandler;
    this.pulseIntervals = [5, 10, 3, 7]; // minutes
    this.currentPulseIndex = 0;
    this.backlogOffset = 0;
  }

  start() {
    console.log('💓 Reminder Service started');
    setTimeout(() => this.runCycle(), 5000);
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

      console.log(`💓 Reminder Pulse: Sending ${prioritized.length} alerts.`);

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
              message: `Alerta #${emergency.id.split('_')[1] || emergency.id.substring(0, 6)} sin atención hace ${durationStr}.`,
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
      console.error('❌ Error in Reminder Service:', error);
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
}

module.exports = ReminderService;
