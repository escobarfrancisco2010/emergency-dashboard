const FirebaseModel = require('../models/FirebaseModel');
// Emergencies are now managed primarily through Firebase Firestore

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
    
    this.activeEmergencies.set(emergencyId, emergency);
    return emergency;
  }

  async updateLocation(emergencyId, location) {
    const emergency = this.activeEmergencies.get(emergencyId);
    if (!emergency) return null;

    emergency.location = location;
    emergency.lastLocationUpdate = new Date().toISOString();

    await FirebaseModel.saveEmergency(emergency);
    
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
    
    return emergency;
  }

  async assignOperator(emergencyId, operator, notes) {
    const emergency = this.activeEmergencies.get(emergencyId);
    if (!emergency) return null;

    emergency.assignedOperator = operator || '';
    emergency.assignmentNotes = notes || '';
    emergency.assignedAt = new Date().toISOString();

    await FirebaseModel.saveEmergency(emergency);
    
    return emergency;
  }

  async addComment(emergencyId, operator, text) {
    let emergency = this.activeEmergencies.get(emergencyId);
    if (!emergency) {
      emergency = await FirebaseModel.getById(emergencyId);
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
    
    return { emergency, newComment };
  }

  getActiveEmergencies() {
    return Array.from(this.activeEmergencies.values());
  }

  async getAllEmergencies(page = 1, limit = 10) {
    return await FirebaseModel.getAll(page, limit);
  }

  async getStats() {
    return await FirebaseModel.getStats();
  }

  async getAnalytics(days = 30) {
    const [trends, responseTimes, locations, triggerTypes, generalStats] = await Promise.all([
      FirebaseModel.getTrends(days),
      FirebaseModel.getResponseTimes(7),
      FirebaseModel.getLocationStats(days),
      FirebaseModel.getTriggerTypeStats(days),
      FirebaseModel.getGeneralStats(days)
    ]);
    return { trends, responseTimes, locations, triggerTypes, generalStats };
  }
}

module.exports = new EmergencyService();
