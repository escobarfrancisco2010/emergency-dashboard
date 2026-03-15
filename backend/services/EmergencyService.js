const FirebaseModel = require('../models/FirebaseModel');
const EmergencyModel = require('../models/EmergencyModel'); // Mantener temporalmente para compatibilidad si es necesario

class EmergencyService {
  constructor() {
    this.activeEmergencies = new Map();
    this.emergencyCounter = 0;
  }

  async init() {
    await this.loadActiveEmergenciesFromDB();
  }

  async loadActiveEmergenciesFromDB() {
    try {
      const emergencies = await FirebaseModel.getActiveEmergencies();
      this.activeEmergencies.clear();
      emergencies.forEach(emergency => {
        this.activeEmergencies.set(emergency.id, emergency);
      });
      console.log(`🔥 Loaded ${this.activeEmergencies.size} active emergencies from Firestore`);
    } catch (error) {
      console.error('❌ Error loading active emergencies from Firestore:', error);
      // Fallback a SQLite si Firestore falla (opcional, pero mejor cargar de SQLite si hay datos)
      try {
        const sqlEmergencies = await EmergencyModel.getActive();
        sqlEmergencies.forEach(emergency => {
          if (!this.activeEmergencies.has(emergency.id)) {
            this.activeEmergencies.set(emergency.id, emergency);
          }
        });
      } catch (sqlErr) {}
    }
  }

  async createEmergency(data) {
    const emergencyId = data.emergencyId || `emergency_${++this.emergencyCounter}`;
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
      trackingId: data.trackingId,
      sessionId: data.sessionId,
      originalTimestamp: data.originalTimestamp
    };

    await FirebaseModel.saveEmergency(emergency);
    // Backup opcional en SQLite
    try { await EmergencyModel.create(emergency); } catch(e) {}
    
    this.activeEmergencies.set(emergencyId, emergency);
    return emergency;
  }

  async updateLocation(emergencyId, location) {
    const emergency = this.activeEmergencies.get(emergencyId);
    if (!emergency) return null;

    emergency.location = location;
    emergency.lastLocationUpdate = new Date().toISOString();

    await FirebaseModel.saveEmergency(emergency);
    // Backup opcional en SQLite
    try { 
      await EmergencyModel.saveLocationHistory(emergencyId, location);
      await EmergencyModel.update(emergency); 
    } catch(e) {}
    
    return emergency;
  }

  async resolveEmergency(emergencyId, notes) {
    const emergency = this.activeEmergencies.get(emergencyId);
    if (!emergency) return null;

    emergency.status = 'resolved';
    emergency.resolvedAt = new Date().toISOString();
    emergency.resolutionNotes = notes || '';

    await FirebaseModel.updateStatus(emergencyId, 'resolved', {
      resolvedAt: emergency.resolvedAt,
      resolutionNotes: emergency.resolutionNotes
    });
    
    // Backup opcional en SQLite
    try { await EmergencyModel.update(emergency); } catch(e) {}
    
    this.activeEmergencies.delete(emergencyId);
    return emergency;
  }

  async cancelEmergency(emergencyId, notes) {
    const emergency = this.activeEmergencies.get(emergencyId);
    if (!emergency) return null;

    emergency.status = 'cancelled';
    emergency.cancelledAt = new Date().toISOString();
    emergency.cancellationReason = notes || '';

    await FirebaseModel.updateStatus(emergencyId, 'cancelled', {
      cancelledAt: emergency.cancelledAt,
      cancellationReason: emergency.cancellationReason
    });
    
    // Backup opcional en SQLite
    try { await EmergencyModel.update(emergency); } catch(e) {}
    
    this.activeEmergencies.delete(emergencyId);
    return emergency;
  }

  async attendEmergency(emergencyId, operator, notes) {
    const emergency = this.activeEmergencies.get(emergencyId);
    if (!emergency) return null;

    emergency.status = 'attending';
    emergency.attendingAt = new Date().toISOString();
    emergency.attendanceNotes = notes || '';
    emergency.assignedOperator = operator || '';

    await FirebaseModel.updateStatus(emergencyId, 'attending', {
      attendingAt: emergency.attendingAt,
      attendanceNotes: emergency.attendanceNotes,
      assignedOperator: emergency.assignedOperator
    });
    
    // Backup opcional en SQLite
    try { await EmergencyModel.update(emergency); } catch(e) {}
    
    return emergency;
  }

  async assignOperator(emergencyId, operator, notes) {
    const emergency = this.activeEmergencies.get(emergencyId);
    if (!emergency) return null;

    emergency.assignedOperator = operator || '';
    emergency.assignmentNotes = notes || '';
    emergency.assignedAt = new Date().toISOString();

    await FirebaseModel.saveEmergency(emergency);
    // Backup opcional en SQLite
    try { await EmergencyModel.update(emergency); } catch(e) {}
    
    return emergency;
  }

  async addComment(emergencyId, operator, text) {
    let emergency = this.activeEmergencies.get(emergencyId);
    if (!emergency) {
      emergency = await EmergencyModel.getById(emergencyId);
    }

    if (!emergency) return null;

    if (!emergency.comments) emergency.comments = [];
    const newComment = {
      text,
      operator: operator || 'Operador Central',
      timestamp: new Date().toISOString()
    };
    emergency.comments.push(newComment);

    await FirebaseModel.saveEmergency(emergency);
    // Backup opcional en SQLite
    try { await EmergencyModel.update(emergency); } catch(e) {}
    
    return { emergency, newComment };
  }

  async requestReinforcements(emergencyId, source, message) {
    let emergency = this.activeEmergencies.get(emergencyId);
    if (!emergency) {
      emergency = await FirebaseModel.getById(emergencyId);
    }

    if (!emergency) return null;

    emergency.needsReinforcements = true;
    
    // También añadir como comentario para la cronología
    if (!emergency.comments) emergency.comments = [];
    const newComment = {
      text: `🚨 REFUERZOS: ${message || 'Solicitud de refuerzos desde dispositivo.'}`,
      operator: source || 'Sistema',
      timestamp: new Date().toISOString()
    };
    emergency.comments.push(newComment);

    await FirebaseModel.saveEmergency(emergency);
    // Backup opcional en SQLite
    try { await EmergencyModel.update(emergency); } catch(e) {}
    
    return { emergency, newComment };
  }

  getActiveEmergencies() {
    return Array.from(this.activeEmergencies.values());
  }

  async getAllEmergencies(page = 1, limit = 10) {
    return await EmergencyModel.getAll(page, limit);
  }

  async getStats() {
    return await EmergencyModel.getStats();
  }

  async getAnalytics(days = 30) {
    const [trends, responseTimes, locations, triggerTypes, generalStats] = await Promise.all([
      EmergencyModel.getTrends(days),
      EmergencyModel.getResponseTimes(7),
      EmergencyModel.getLocationStats(days),
      EmergencyModel.getTriggerTypeStats(days),
      EmergencyModel.getGeneralStats(days)
    ]);
    return { trends, responseTimes, locations, triggerTypes, generalStats };
  }
}

module.exports = new EmergencyService();
