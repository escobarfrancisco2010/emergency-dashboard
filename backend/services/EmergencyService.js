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
    
    // Enrich location before saving
    if (data.location) {
      data.location = await this.enrichLocationData(data.location);
    }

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

    // Enrich location on update
    emergency.location = await this.enrichLocationData(location);
    emergency.lastLocationUpdate = new Date().toISOString();

    await FirebaseModel.saveEmergency(emergency);
    
    return emergency;
  }

  /**
   * Enriches location data with specific fields: referencePoint, city, neighborhood.
   * Extracts data from fullAddress or uses reverse geocoding if structured fields are missing.
   */
  async enrichLocationData(location) {
    if (!location) return {};
    
    const enrichedLocation = { ...location };
    if (!enrichedLocation.address) enrichedLocation.address = {};

    // If address is just a string, convert to object
    if (typeof enrichedLocation.address === 'string') {
      const fullAddress = enrichedLocation.address;
      enrichedLocation.address = { fullAddress };
    }

    const addr = enrichedLocation.address;

    // 1. Try reverse geocoding if lat/lon are present and fields are missing
    if (location.latitude && location.longitude && (!addr.city || !addr.neighborhood)) {
      try {
        const geoData = await this.reverseGeocode(location.latitude, location.longitude);
        if (geoData && geoData.address) {
          const gAddr = geoData.address;
          
          // Suburb usually maps to barrio, city/town to city
          if (!addr.city) addr.city = gAddr.city || gAddr.town || gAddr.village || gAddr.municipality || 'Desconocida';
          if (!addr.neighborhood) addr.neighborhood = gAddr.suburb || gAddr.neighbourhood || gAddr.quarter || 'N/A';
          if (!addr.street) addr.street = gAddr.road || gAddr.pedestrian || gAddr.highway || '';
          if (!addr.fullAddress) addr.fullAddress = geoData.display_name;
        }
      } catch (error) {
        console.error('❌ Reverse geocoding failed, falling back to heuristics:', error);
      }
    }

    // 2. Fallback heuristic extraction from fullAddress if still missing
    if (addr.fullAddress && (!addr.city || !addr.neighborhood || !addr.street)) {
      const parts = addr.fullAddress.split(',').map(p => p.trim());
      if (parts.length >= 3) {
        if (!addr.street) addr.street = parts[0];
        if (!addr.neighborhood) addr.neighborhood = parts[1];
        if (!addr.city) addr.city = parts[parts.length - 2];
      }
    }

    // 3. Final fallback for referencePoint (prioritize street name as requested)
    if (!addr.referencePoint) {
      if (addr.street) {
        addr.referencePoint = addr.street;
        if (addr.neighborhood && addr.neighborhood !== 'N/A') {
          addr.referencePoint += ` (${addr.neighborhood})`;
        }
      } else if (addr.fullAddress) {
        addr.referencePoint = addr.fullAddress.split(',')[0];
      } else {
        addr.referencePoint = "Ubicación en proceso de identificación...";
      }
    }

    return enrichedLocation;
  }

  /**
   * Performs reverse geocoding using Nominatim (OpenStreetMap).
   */
  async reverseGeocode(lat, lon) {
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1`;
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'EmergencyDashboard/1.0 (escobarf@gmail.com)'
        }
      });
      
      if (!response.ok) return null;
      return await response.json();
    } catch (error) {
      console.error('❌ Error in reverseGeocode:', error);
      return null;
    }
  }
 
  /**
   * Asegura que una emergencia esté disponible en memoria, buscándola en Firestore si es necesario.
   */
  async _ensureEmergency(emergencyId) {
    let emergency = this.activeEmergencies.get(emergencyId);
    
    if (!emergency) {
      console.log(`🔍 Emergency ${emergencyId} not in memory, fetching from Firestore...`);
      emergency = await FirebaseModel.getById(emergencyId);
      
      if (emergency && ['active', 'attending', 'pending_confirmation'].includes(emergency.status)) {
        console.log(`✅ Recovered emergency ${emergencyId} from Firestore and added to memory map.`);
        this.activeEmergencies.set(emergencyId, emergency);
      }
    }
    
    return emergency;
  }
 
  async resolveEmergency(emergencyId, notes) {
    const emergency = await this._ensureEmergency(emergencyId);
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

  /**
   * Cierra automáticamente una emergencia por falta de respuesta del usuario.
   */
  async autoResolve(emergencyId) {
    const emergency = await this._ensureEmergency(emergencyId);
    if (!emergency) return null;

    console.log(`🕒 Auto-resolviendo emergencia ${emergencyId} por tiempo de gracia excedido.`);

    emergency.status = 'resolved';
    emergency.resolvedAt = new Date().toISOString();
    emergency.resolutionNotes = 'CIERRE AUTOMÁTICO: Tiempo de gracia excedido (sin respuesta del usuario).';

    if (!emergency.comments) emergency.comments = [];
    emergency.comments.push({
      text: '🏁 CIERRE AUTOMÁTICO POR TIEMPO DE GRACIA EXCEDIDO.',
      operator: 'Sistema',
      timestamp: new Date().toISOString()
    });

    await FirebaseModel.updateStatus(emergencyId, 'resolved', {
      resolvedAt: emergency.resolvedAt,
      resolutionNotes: emergency.resolutionNotes,
      comments: emergency.comments
    });
    
    this.activeEmergencies.delete(emergencyId);
    return emergency;
  }

  async cancelEmergency(emergencyId, notes) {
    const emergency = await this._ensureEmergency(emergencyId);
    if (!emergency) return null;

    emergency.status = 'cancelled';
    emergency.cancelledAt = new Date().toISOString();
    emergency.cancellationReason = notes || '';

    this.activeEmergencies.delete(emergencyId);
    return emergency;
  }

  async setPendingConfirmation(emergencyId, action, notes, operator) {
    const emergency = await this._ensureEmergency(emergencyId);
    if (!emergency) return null;
    
    const opName = operator || 'Sistema';

    emergency.status = 'pending_confirmation';
    emergency.pendingAction = action; // 'resolve' o 'cancel'
    emergency.updatedAt = new Date().toISOString();
    
    // Registrar en cronología
    if (!emergency.comments) emergency.comments = [];
    emergency.comments.push({
      text: `⏳ SOLICITUD DE CIERRE ENVIADA (${action === 'resolve' ? 'RESOLVER' : 'ANULAR'}).\nEsperando confirmación del usuario.\n${notes ? `Notas: ${notes}` : ''}`,
      operator: opName,
      timestamp: new Date().toISOString()
    });

    await FirebaseModel.updateStatus(emergencyId, 'pending_confirmation', {
      pendingAction: action,
      updatedAt: emergency.updatedAt,
      comments: emergency.comments
    });
    
    return emergency;
  }

  async rejectFinalization(emergencyId, reason) {
    const emergency = await this._ensureEmergency(emergencyId);
    if (!emergency) return null;

    // Revertimos el estado a 'attending' ya que la solicitud de cierre fue denegada
    emergency.status = 'attending';
    emergency.updatedAt = new Date().toISOString();
    delete emergency.pendingAction;

    // Registrar el rechazo en la cronología
    if (!emergency.comments) emergency.comments = [];
    emergency.comments.push({
      text: `🛑 EL USUARIO RECHAZÓ LA FINALIZACIÓN.\nMotivo: ${reason || 'Sin especificar'}`,
      operator: 'Usuario',
      timestamp: new Date().toISOString()
    });

    await FirebaseModel.updateStatus(emergencyId, 'attending', {
      updatedAt: emergency.updatedAt,
      comments: emergency.comments
    });

    return emergency;
  }

  async attendEmergency(emergencyId, operator, notes) {
    const emergency = await this._ensureEmergency(emergencyId);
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
    const emergency = await this._ensureEmergency(emergencyId);
    if (!emergency) return null;

    emergency.assignedOperator = operator || '';
    emergency.assignmentNotes = notes || '';
    emergency.assignedAt = new Date().toISOString();

    await FirebaseModel.saveEmergency(emergency);
    
    return emergency;
  }

  async addComment(emergencyId, operator, text) {
    const emergency = await this._ensureEmergency(emergencyId);
 
    if (!emergency) return null;

    if (!emergency.comments) emergency.comments = [];
    const newComment = {
      text,
      operator: operator || 'Sistema',
      timestamp: new Date().toISOString()
    };
    emergency.comments.push(newComment);

    await FirebaseModel.saveEmergency(emergency);
    
    return { emergency, newComment };
  }

  async requestReinforcements(emergencyId, source, message) {
    const emergency = await this._ensureEmergency(emergencyId);
 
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

  async getAllEmergencies(page = 1, limit = 10, filters = {}) {
    return await FirebaseModel.getAll(page, limit, filters);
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
