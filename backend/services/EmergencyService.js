const EmergencyModel = require('../models/EmergencyModel');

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
      const emergencies = await EmergencyModel.getActive();
      this.activeEmergencies.clear();
      emergencies.forEach(emergency => {
        this.activeEmergencies.set(emergency.id, emergency);
      });
      console.log(`✅ Loaded ${this.activeEmergencies.size} active emergencies from DB`);
    } catch (error) {
      console.error('❌ Error loading active emergencies:', error);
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

    await EmergencyModel.create(emergency);
    this.activeEmergencies.set(emergencyId, emergency);
    return emergency;
  }

  async updateLocation(emergencyId, location) {
    const emergency = this.activeEmergencies.get(emergencyId);
    if (!emergency) return null;

    emergency.location = location;
    emergency.lastLocationUpdate = new Date().toISOString();

    await EmergencyModel.saveLocationHistory(emergencyId, location);
    await EmergencyModel.update(emergency);
    return emergency;
  }

  async resolveEmergency(emergencyId, notes) {
    const emergency = this.activeEmergencies.get(emergencyId);
    if (!emergency) return null;

    emergency.status = 'resolved';
    emergency.resolvedAt = new Date().toISOString();
    emergency.resolutionNotes = notes || '';

    await EmergencyModel.update(emergency);
    this.activeEmergencies.delete(emergencyId);
    return emergency;
  }

  async cancelEmergency(emergencyId, notes) {
    const emergency = this.activeEmergencies.get(emergencyId);
    if (!emergency) return null;

    emergency.status = 'cancelled';
    emergency.cancelledAt = new Date().toISOString();
    emergency.cancellationReason = notes || '';

    await EmergencyModel.update(emergency);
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

    await EmergencyModel.update(emergency);
    return emergency;
  }

  async assignOperator(emergencyId, operator, notes) {
    const emergency = this.activeEmergencies.get(emergencyId);
    if (!emergency) return null;

    emergency.assignedOperator = operator || '';
    emergency.assignmentNotes = notes || '';
    emergency.assignedAt = new Date().toISOString();

    await EmergencyModel.update(emergency);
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

    await EmergencyModel.update(emergency);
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
