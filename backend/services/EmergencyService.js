const FirebaseModel = require('../models/FirebaseModel');
const EmergencyModel = require('../models/EmergencyModel');
const SettingsModel = require('../models/SettingsModel');
const logger = require('./LoggerService');
const config = require('../config/app-config');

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
      const bypassFirebase = await SettingsModel.get('bypass_firebase');
      let emergencies;
      if (bypassFirebase) {
        emergencies = await EmergencyModel.getActiveEmergencies();
        logger.info(`✅ Loaded ${emergencies.length} active emergencies from SQLite (Bypass mode)`);
      } else {
        emergencies = await FirebaseModel.getActiveEmergencies();
        logger.info(`✅ Loaded ${emergencies.length} active emergencies from Firebase`);
      }
      
      this.activeEmergencies.clear();
      emergencies.forEach(emergency => {
        this.activeEmergencies.set(emergency.id, emergency);
      });
    } catch (error) {
      logger.error('❌ Error loading active emergencies from DB:', error);
    }
  }

  async createEmergency(data) {
    const emergencyId = data.emergencyId || `${config.emergency.idPrefix}${++this.emergencyCounter}`;
    
    // Enrich location before saving
    if (data.location) {
      data.location = await this.enrichLocationData(data.location);
    }

    const emergency = {
      id: emergencyId,
      status: 'active',
      triggerType: data.triggerType || config.emergency.defaultTriggerType,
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

    const bypassFirebase = await SettingsModel.get('bypass_firebase');
    if (bypassFirebase) {
      await EmergencyModel.saveEmergency(emergency);
      logger.info(`✅ Emergency saved to SQLite (Bypass mode): ${emergencyId}`);
    } else {
      await FirebaseModel.saveEmergency(emergency);
      // Opcional: también guardarlo en SQLite local como backup
      await EmergencyModel.saveEmergency(emergency);
    }
    
    this.activeEmergencies.set(emergencyId, emergency);
    return emergency;
  }

  async updateLocation(emergencyId, location) {
    const emergency = this.activeEmergencies.get(emergencyId);
    if (!emergency) return null;

    // Enrich location on update
    emergency.location = await this.enrichLocationData(location);
    emergency.lastLocationUpdate = new Date().toISOString();

    const bypassFirebase = await SettingsModel.get('bypass_firebase');
    if (bypassFirebase) {
      await EmergencyModel.update(emergency);
    } else {
      await FirebaseModel.saveEmergency(emergency);
      // Opcional: backup local
      await EmergencyModel.update(emergency);
    }
    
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
        logger.error('❌ Reverse geocoding failed, falling back to heuristics:', error);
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
      const url = `${config.geo.nominatimUrl}?format=json&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1`;
      const response = await fetch(url, {
        headers: {
          'User-Agent': config.geo.userAgent
        }
      });
      
      if (!response.ok) return null;
      return await response.json();
    } catch (error) {
      logger.error('❌ Error in reverseGeocode:', error);
      return null;
    }
  }
 
  /**
   * Asegura que una emergencia esté disponible en memoria, buscándola en Firestore si es necesario.
   */
  async _ensureEmergency(emergencyId) {
    let emergency = this.activeEmergencies.get(emergencyId);
    
    if (!emergency) {
      // Intentar recuperar de Firestore si no está en la caché de memoria
      emergency = await FirebaseModel.getById(emergencyId);
      
      if (emergency && config.emergency.validStatuses.slice(0, 3).includes(emergency.status)) {
        logger.info(`✅ Recovered emergency ${emergencyId} from Firestore and added to memory map.`);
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

    const bypassFirebase = await SettingsModel.get('bypass_firebase');
    if (bypassFirebase) {
      await EmergencyModel.update(emergency);
    } else {
      await FirebaseModel.updateStatus(emergencyId, 'resolved', {
        resolvedAt: emergency.resolvedAt,
        resolutionNotes: emergency.resolutionNotes
      });
      await EmergencyModel.update(emergency);
    }
    
    this.activeEmergencies.delete(emergencyId);
    return emergency;
  }

  /**
   * Cierra automáticamente una emergencia por falta de respuesta del usuario.
   */
  async autoResolve(emergencyId) {
    const emergency = await this._ensureEmergency(emergencyId);
    if (!emergency) return null;

    // Determinar si debemos cancelar o resolver basado en la acción pendiente
    const isCancelAction = emergency.pendingAction === 'cancel';
    const finalStatus = isCancelAction ? 'cancelled' : 'resolved';
    const actionLabel = isCancelAction ? 'ANULACIÓN' : 'RESOLUCIÓN';

    logger.info(`🕒 Auto-finalizando emergencia ${emergencyId} (${finalStatus}) por tiempo de espera agotado.`);

    emergency.status = finalStatus;
    const now = new Date().toISOString();
    
    const updateData = {
      status: finalStatus,
      updatedAt: now,
      comments: emergency.comments || []
    };

    if (isCancelAction) {
      emergency.cancelledAt = now;
      emergency.cancellationReason = 'CIERRE AUTOMÁTICO: Sin respuesta del usuario a la solicitud de anulación.';
      updateData.cancelledAt = now;
      updateData.cancellationReason = emergency.cancellationReason;
    } else {
      emergency.resolvedAt = now;
      emergency.resolutionNotes = 'CIERRE AUTOMÁTICO: Sin respuesta del usuario a la solicitud de finalización.';
      updateData.resolvedAt = now;
      updateData.resolutionNotes = emergency.resolutionNotes;
    }

    if (!emergency.comments) emergency.comments = [];
    emergency.comments.push({
      text: `🏁 CIERRE AUTOMÁTICO POR TIEMPO DE ESPERA AGOTADO (${actionLabel}).`,
      operator: 'Sistema',
      timestamp: now
    });
    updateData.comments = emergency.comments;

    const bypassFirebase = await SettingsModel.get('bypass_firebase');
    if (bypassFirebase) {
      await EmergencyModel.update(emergency);
    } else {
      await FirebaseModel.updateStatus(emergencyId, finalStatus, updateData);
      await EmergencyModel.update(emergency);
    }
    
    this.activeEmergencies.delete(emergencyId);
    return emergency;
  }

  async cancelEmergency(emergencyId, notes) {
    const emergency = await this._ensureEmergency(emergencyId);
    if (!emergency) return null;

    const now = new Date().toISOString();
    emergency.status = 'cancelled';
    emergency.cancelledAt = now;
    emergency.cancellationReason = notes || '';

    // PERSISTENCIA: Guardar cambio en Firestore para que el Dashboard vea la sincronización
    const bypassFirebase = await SettingsModel.get('bypass_firebase');
    if (bypassFirebase) {
      await EmergencyModel.update(emergency);
    } else {
      await FirebaseModel.updateStatus(emergencyId, 'cancelled', {
        cancelledAt: emergency.cancelledAt,
        cancellationReason: emergency.cancellationReason
      });
      await EmergencyModel.update(emergency);
    }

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

    const bypassFirebase = await SettingsModel.get('bypass_firebase');
    if (bypassFirebase) {
      await EmergencyModel.update(emergency);
    } else {
      await FirebaseModel.updateStatus(emergencyId, 'pending_confirmation', {
        pendingAction: action,
        updatedAt: emergency.updatedAt,
        comments: emergency.comments
      });
      await EmergencyModel.update(emergency);
    }
    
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

    const bypassFirebase = await SettingsModel.get('bypass_firebase');
    if (bypassFirebase) {
      await EmergencyModel.update(emergency);
    } else {
      await FirebaseModel.updateStatus(emergencyId, 'attending', {
        updatedAt: emergency.updatedAt,
        comments: emergency.comments
      });
      await EmergencyModel.update(emergency);
    }

    return emergency;
  }

  async attendEmergency(emergencyId, operator, notes) {
    const emergency = await this._ensureEmergency(emergencyId);
    if (!emergency) return null;

    emergency.status = 'attending';
    emergency.attendingAt = new Date().toISOString();
    emergency.attendanceNotes = notes || '';
    emergency.assignedOperator = operator || '';

    const bypassFirebase = await SettingsModel.get('bypass_firebase');
    if (bypassFirebase) {
      await EmergencyModel.update(emergency);
    } else {
      await FirebaseModel.updateStatus(emergencyId, 'attending', {
        attendingAt: emergency.attendingAt,
        attendanceNotes: emergency.attendanceNotes,
        assignedOperator: emergency.assignedOperator
      });
      await EmergencyModel.update(emergency);
    }
    
    return emergency;
  }

  async assignOperator(emergencyId, operator, notes) {
    const emergency = await this._ensureEmergency(emergencyId);
    if (!emergency) return null;

    emergency.assignedOperator = operator || '';
    emergency.assignmentNotes = notes || '';
    emergency.assignedAt = new Date().toISOString();

    return this._saveToDB(emergency);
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

    await this._saveToDB(emergency);
    return { emergency, newComment };
  }

  async requestReinforcements(emergencyId, source, message) {
    const emergency = await this._ensureEmergency(emergencyId);
    if (!emergency) return null;

    emergency.needsReinforcements = true;
    if (!emergency.comments) emergency.comments = [];
    const newComment = {
      text: `🚨 REFUERZOS: ${message || 'Solicitud de refuerzos desde dispositivo.'}`,
      operator: source || 'Sistema',
      timestamp: new Date().toISOString()
    };
    emergency.comments.push(newComment);

    await this._saveToDB(emergency);
    return { emergency, newComment };
  }

  async _saveToDB(emergency) {
    const bypassFirebase = await SettingsModel.get('bypass_firebase');
    if (bypassFirebase) {
      await EmergencyModel.update(emergency);
    } else {
      await FirebaseModel.saveEmergency(emergency);
      await EmergencyModel.update(emergency);
    }
    return emergency;
  }

  getActiveEmergencies() {
    return Array.from(this.activeEmergencies.values());
  }

  async getAllEmergencies(page = 1, limit = 10, filters = {}) {
    const bypassFirebase = await SettingsModel.get('bypass_firebase');
    if (bypassFirebase) {
      return await EmergencyModel.getAll(page, limit, filters);
    }
    return await FirebaseModel.getAll(page, limit, filters);
  }

  async getStats() {
    const bypassFirebase = await SettingsModel.get('bypass_firebase');
    if (bypassFirebase) {
      return await EmergencyModel.getStats();
    }
    return await FirebaseModel.getStats();
  }

  async getAnalytics(days = 30) {
    const bypassFirebase = await SettingsModel.get('bypass_firebase');
    if (bypassFirebase) {
      const [trends, responseTimes, locations, triggerTypes, generalStats] = await Promise.all([
        EmergencyModel.getTrends(days),
        EmergencyModel.getResponseTimes(7),
        EmergencyModel.getLocationStats(days),
        EmergencyModel.getTriggerTypeStats(days),
        EmergencyModel.getGeneralStats(days)
      ]);
      return { trends, responseTimes, locations, triggerTypes, generalStats };
    }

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
